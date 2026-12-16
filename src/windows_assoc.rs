use crate::protocol::is_unc_path_str;
use crate::util::{strip_verbatim_str, to_wide_null};
use std::os::windows::process::CommandExt;
use std::path::Path;
use std::process::Command;
use std::sync::Mutex;
use windows::core::{w, PCWSTR};
use windows::Win32::Foundation::{COLORREF, ERROR_FILE_NOT_FOUND, HWND};
use windows::Win32::Graphics::Dwm::{
    DwmSetWindowAttribute, DWMSBT_MAINWINDOW, DWMSBT_NONE, DWMWA_CAPTION_COLOR,
    DWMWA_COLOR_DEFAULT, DWMWA_SYSTEMBACKDROP_TYPE, DWMWA_TEXT_COLOR,
    DWMWA_USE_IMMERSIVE_DARK_MODE, DWMWINDOWATTRIBUTE, DWM_SYSTEMBACKDROP_TYPE,
};
use windows::Win32::Graphics::Gdi::{CreateSolidBrush, DeleteObject, InvalidateRect, HGDIOBJ};
use windows::Win32::System::Registry::{
    RegCloseKey, RegCreateKeyW, RegDeleteTreeW, RegDeleteValueW, RegOpenKeyExW, RegQueryValueExW,
    RegSetValueExW, HKEY, HKEY_CURRENT_USER, KEY_READ, KEY_WRITE, REG_DWORD, REG_SZ,
    REG_VALUE_TYPE,
};
use windows::Win32::UI::Shell::{SHChangeNotify, ShellExecuteW, SHCNE_ASSOCCHANGED, SHCNF_IDLIST};
use windows::Win32::UI::WindowsAndMessaging::{
    SetClassLongPtrW, GCLP_HBRBACKGROUND, SW_SHOWNORMAL,
};

pub const PROG_ID: &str = "GlimpseMD.Markdown";
pub const EXTENSIONS: [&str; 4] = [".md", ".markdown", ".mdown", ".mkd"];

struct RegKey(HKEY);

impl Drop for RegKey {
    fn drop(&mut self) {
        unsafe {
            let _ = RegCloseKey(self.0);
        }
    }
}

fn reg_create(subkey: &str) -> Result<RegKey, String> {
    let wide = to_wide_null(subkey);
    let mut hkey = HKEY::default();
    let status = unsafe { RegCreateKeyW(HKEY_CURRENT_USER, PCWSTR(wide.as_ptr()), &mut hkey) };
    if status.is_ok() {
        Ok(RegKey(hkey))
    } else {
        Err(format!("RegCreateKeyW({subkey}) failed: {:?}", status))
    }
}

fn reg_open_read(subkey: &str) -> Option<RegKey> {
    let wide = to_wide_null(subkey);
    let mut hkey = HKEY::default();
    let status = unsafe {
        RegOpenKeyExW(
            HKEY_CURRENT_USER,
            PCWSTR(wide.as_ptr()),
            Some(0),
            KEY_READ,
            &mut hkey,
        )
    };
    if status.is_ok() {
        Some(RegKey(hkey))
    } else {
        None
    }
}

fn reg_open_write(subkey: &str) -> Option<RegKey> {
    let wide = to_wide_null(subkey);
    let mut hkey = HKEY::default();
    let status = unsafe {
        RegOpenKeyExW(
            HKEY_CURRENT_USER,
            PCWSTR(wide.as_ptr()),
            Some(0),
            KEY_WRITE,
            &mut hkey,
        )
    };
    if status.is_ok() {
        Some(RegKey(hkey))
    } else {
        None
    }
}

fn reg_set_sz(key: &RegKey, value_name: Option<&str>, data: &str) -> Result<(), String> {
    let name_wide = value_name.map(to_wide_null);
    let name_ptr = match &name_wide {
        Some(w) => PCWSTR(w.as_ptr()),
        None => PCWSTR::null(),
    };
    let data_wide = to_wide_null(data);
    let bytes =
        unsafe { std::slice::from_raw_parts(data_wide.as_ptr() as *const u8, data_wide.len() * 2) };
    let status = unsafe { RegSetValueExW(key.0, name_ptr, Some(0), REG_SZ, Some(bytes)) };
    if status.is_ok() {
        Ok(())
    } else {
        Err(format!("RegSetValueExW failed: {:?}", status))
    }
}

fn reg_get_sz(key: &RegKey, value_name: Option<&str>) -> Option<String> {
    let name_wide = value_name.map(to_wide_null);
    let name_ptr = match &name_wide {
        Some(w) => PCWSTR(w.as_ptr()),
        None => PCWSTR::null(),
    };
    let mut kind = REG_VALUE_TYPE::default();
    let mut size = 0u32;
    let status = unsafe {
        RegQueryValueExW(
            key.0,
            name_ptr,
            None,
            Some(&mut kind),
            None,
            Some(&mut size),
        )
    };
    if !status.is_ok() || kind != REG_SZ || size == 0 {
        return None;
    }
    let mut buf = vec![0u8; size as usize];
    let status = unsafe {
        RegQueryValueExW(
            key.0,
            name_ptr,
            None,
            Some(&mut kind),
            Some(buf.as_mut_ptr()),
            Some(&mut size),
        )
    };
    if !status.is_ok() {
        return None;
    }
    let u16_slice =
        unsafe { std::slice::from_raw_parts(buf.as_ptr() as *const u16, (size as usize) / 2) };
    let end = u16_slice
        .iter()
        .position(|&c| c == 0)
        .unwrap_or(u16_slice.len());
    Some(String::from_utf16_lossy(&u16_slice[..end]))
}

fn reg_has_value(key: &RegKey, value_name: &str) -> bool {
    let name_wide = to_wide_null(value_name);
    let mut size = 0u32;
    let status = unsafe {
        RegQueryValueExW(
            key.0,
            PCWSTR(name_wide.as_ptr()),
            None,
            None,
            None,
            Some(&mut size),
        )
    };
    status.is_ok()
}

fn reg_delete_tree(subkey: &str) -> Result<(), String> {
    let wide = to_wide_null(subkey);
    let status = unsafe { RegDeleteTreeW(HKEY_CURRENT_USER, PCWSTR(wide.as_ptr())) };
    if status.is_ok() || status == ERROR_FILE_NOT_FOUND {
        Ok(())
    } else {
        Err(format!("RegDeleteTreeW({subkey}) failed: {:?}", status))
    }
}

fn reg_delete_value(subkey: &str, value_name: &str) {
    if let Some(key) = reg_open_write(subkey) {
        let wide = to_wide_null(value_name);
        let _ = unsafe { RegDeleteValueW(key.0, PCWSTR(wide.as_ptr())) };
    }
}

fn exe_file_name(exe_path: &Path) -> String {
    exe_path
        .file_name()
        .and_then(|s| s.to_str())
        .filter(|s| !s.is_empty())
        .unwrap_or("glimpsemd.exe")
        .to_string()
}

pub trait RegistryBackend {
    fn set_sz(&mut self, subkey: &str, value_name: Option<&str>, data: &str) -> Result<(), String>;
    fn get_sz(&self, subkey: &str, value_name: Option<&str>) -> Option<String>;
    fn has_value(&self, subkey: &str, value_name: &str) -> bool;
    fn delete_tree(&mut self, subkey: &str) -> Result<(), String>;
    fn delete_value(&mut self, subkey: &str, value_name: &str);
}

struct HkcuRegistry;

impl RegistryBackend for HkcuRegistry {
    fn set_sz(&mut self, subkey: &str, value_name: Option<&str>, data: &str) -> Result<(), String> {
        let key = reg_create(subkey)?;
        reg_set_sz(&key, value_name, data)
    }

    fn get_sz(&self, subkey: &str, value_name: Option<&str>) -> Option<String> {
        let key = reg_open_read(subkey)?;
        reg_get_sz(&key, value_name)
    }

    fn has_value(&self, subkey: &str, value_name: &str) -> bool {
        reg_open_read(subkey).is_some_and(|key| reg_has_value(&key, value_name))
    }

    fn delete_tree(&mut self, subkey: &str) -> Result<(), String> {
        reg_delete_tree(subkey)
    }

    fn delete_value(&mut self, subkey: &str, value_name: &str) {
        reg_delete_value(subkey, value_name);
    }
}

pub fn register_with_backend<R: RegistryBackend>(
    reg: &mut R,
    base_subkey: &str,
    exe_path: &Path,
) -> Result<(), String> {
    let exe_str = strip_verbatim_str(exe_path);
    let exe_name = exe_file_name(exe_path);
    let command = format!("\"{exe_str}\" \"%1\"");
    let icon = format!("\"{exe_str}\",0");

    let prog_root = format!(r"{base_subkey}\{PROG_ID}");
    reg.set_sz(&prog_root, None, "Markdown Document")?;
    reg.set_sz(&prog_root, Some("FriendlyTypeName"), "Markdown Document")?;
    reg.set_sz(&format!(r"{prog_root}\DefaultIcon"), None, &icon)?;
    reg.set_sz(&format!(r"{prog_root}\shell\open\command"), None, &command)?;

    let app_root = format!(r"{base_subkey}\Applications\{exe_name}");
    reg.set_sz(&app_root, Some("FriendlyAppName"), "GlimpseMD")?;
    reg.set_sz(&format!(r"{app_root}\shell\open\command"), None, &command)?;

    let sup_types = format!(r"{app_root}\SupportedTypes");
    for ext in EXTENSIONS {
        reg.set_sz(&sup_types, Some(ext), "")?;
        reg.set_sz(
            &format!(r"{base_subkey}\{ext}\OpenWithProgids"),
            Some(PROG_ID),
            "",
        )?;
    }

    Ok(())
}

pub fn unregister_with_backend<R: RegistryBackend>(
    reg: &mut R,
    base_subkey: &str,
) -> Result<(), String> {
    reg.delete_tree(&format!(r"{base_subkey}\{PROG_ID}"))?;
    let exe_name = std::env::current_exe()
        .map(|p| exe_file_name(&p))
        .unwrap_or_else(|_| "glimpsemd.exe".to_string());
    reg.delete_tree(&format!(r"{base_subkey}\Applications\{exe_name}"))?;
    reg.delete_tree(&format!(r"{base_subkey}\Applications\glimpsemd.exe"))?;
    for ext in EXTENSIONS {
        reg.delete_value(&format!(r"{base_subkey}\{ext}\OpenWithProgids"), PROG_ID);
    }
    Ok(())
}

pub fn is_registered_with_backend<R: RegistryBackend>(
    reg: &R,
    base_subkey: &str,
    exe_path: &Path,
) -> bool {
    let exe_str = strip_verbatim_str(exe_path);
    let expected_cmd = format!("\"{exe_str}\" \"%1\"");

    let Some(actual_cmd) = reg.get_sz(
        &format!(r"{base_subkey}\{PROG_ID}\shell\open\command"),
        None,
    ) else {
        return false;
    };
    if !actual_cmd.eq_ignore_ascii_case(&expected_cmd) {
        return false;
    }
    reg.has_value(&format!(r"{base_subkey}\.md\OpenWithProgids"), PROG_ID)
}

pub fn register_with_prefix(base_subkey: &str, exe_path: &Path) -> Result<(), String> {
    register_with_backend(&mut HkcuRegistry, base_subkey, exe_path)
}

pub fn unregister_with_prefix(base_subkey: &str) -> Result<(), String> {
    unregister_with_backend(&mut HkcuRegistry, base_subkey)
}

pub fn is_registered_with_prefix(base_subkey: &str, exe_path: &Path) -> bool {
    is_registered_with_backend(&HkcuRegistry, base_subkey, exe_path)
}

pub fn register() -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    register_with_prefix(r"Software\Classes", &exe)?;
    unsafe {
        SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, None, None);
    }
    Ok(())
}

pub fn unregister() -> Result<(), String> {
    unregister_with_prefix(r"Software\Classes")?;
    unsafe {
        SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, None, None);
    }
    Ok(())
}

pub fn is_registered() -> bool {
    let Ok(exe) = std::env::current_exe() else {
        return false;
    };
    is_registered_with_prefix(r"Software\Classes", &exe)
}

fn shell_execute_open(target: &str) -> Result<(), String> {
    let wide = to_wide_null(target);
    let hinst = unsafe {
        ShellExecuteW(
            None,
            w!("open"),
            PCWSTR(wide.as_ptr()),
            None,
            None,
            SW_SHOWNORMAL,
        )
    };
    if (hinst.0 as isize) <= 32 {
        Err(format!(
            "ShellExecuteW failed with code {}",
            hinst.0 as isize
        ))
    } else {
        Ok(())
    }
}

pub fn open_default_apps_settings() -> Result<(), String> {
    shell_execute_open("ms-settings:defaultapps")
}

pub fn open_external_url(url: &str) -> Result<(), String> {
    let trimmed = url.trim();
    let lower = trimmed.to_ascii_lowercase();
    if !(lower.starts_with("http://")
        || lower.starts_with("https://")
        || lower.starts_with("mailto:"))
    {
        return Err("Refused unsafe external URL".to_string());
    }
    shell_execute_open(trimmed)
}

pub fn reveal_in_explorer(path: &Path) -> Result<(), String> {
    let clean = strip_verbatim_str(path);
    if is_unc_path_str(&clean) || clean.contains('"') || !path.exists() {
        return Err("Invalid path for Explorer reveal".to_string());
    }
    Command::new("explorer.exe")
        .raw_arg(format!("/select,\"{clean}\""))
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

pub fn open_folder(path: &Path) -> Result<(), String> {
    let clean = strip_verbatim_str(path);
    if is_unc_path_str(&clean) || !path.is_dir() {
        return Err("Invalid directory path".to_string());
    }
    shell_execute_open(&clean)
}

pub fn open_local_file_with_policy(
    path: &Path,
    open_safe_local_files: bool,
    allowed_exts: &[String],
) -> Result<(), String> {
    let clean = strip_verbatim_str(path);
    if is_unc_path_str(&clean)
        || !path.is_file()
        || !crate::protocol::is_extension_allowed(path, open_safe_local_files, allowed_exts)
    {
        return Err("Refused unsafe or missing local file".to_string());
    }
    shell_execute_open(&clean)
}

pub fn open_local_file(path: &Path) -> Result<(), String> {
    let defaults = crate::protocol::default_allowed_extensions();
    open_local_file_with_policy(path, true, &defaults)
}

pub fn is_system_dark_mode() -> bool {
    let Some(key) = reg_open_read(r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize")
    else {
        return false;
    };
    let mut kind = REG_VALUE_TYPE::default();
    let mut value = 1u32;
    let mut size = std::mem::size_of::<u32>() as u32;
    let status = unsafe {
        RegQueryValueExW(
            key.0,
            w!("AppsUseLightTheme"),
            None,
            Some(&mut kind),
            Some(&mut value as *mut u32 as *mut u8),
            Some(&mut size),
        )
    };
    status.is_ok() && kind == REG_DWORD && value == 0
}

pub fn set_titlebar_dark_mode(hwnd: isize, dark: bool) {
    if hwnd == 0 {
        return;
    }
    let val: i32 = if dark { 1 } else { 0 };
    let hwnd = HWND(hwnd as *mut std::ffi::c_void);
    unsafe {
        let res = DwmSetWindowAttribute(
            hwnd,
            DWMWA_USE_IMMERSIVE_DARK_MODE,
            &val as *const i32 as *const _,
            std::mem::size_of::<i32>() as u32,
        );
        if res.is_err() {
            let _ = DwmSetWindowAttribute(
                hwnd,
                DWMWINDOWATTRIBUTE(19),
                &val as *const i32 as *const _,
                std::mem::size_of::<i32>() as u32,
            );
        }
    }
}

pub fn set_mica_backdrop(hwnd: isize, enabled: bool) {
    if hwnd == 0 {
        return;
    }
    let hwnd = HWND(hwnd as *mut std::ffi::c_void);
    let backdrop: DWM_SYSTEMBACKDROP_TYPE = if enabled {
        DWMSBT_MAINWINDOW
    } else {
        DWMSBT_NONE
    };
    unsafe {
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_SYSTEMBACKDROP_TYPE,
            &backdrop as *const DWM_SYSTEMBACKDROP_TYPE as *const _,
            std::mem::size_of::<DWM_SYSTEMBACKDROP_TYPE>() as u32,
        );
    }
}

pub fn set_titlebar_colors(hwnd: isize, caption_bgr: Option<u32>, text_bgr: Option<u32>) {
    if hwnd == 0 {
        return;
    }
    let hwnd = HWND(hwnd as *mut std::ffi::c_void);
    let cap = caption_bgr.unwrap_or(DWMWA_COLOR_DEFAULT);
    let txt = text_bgr.unwrap_or(DWMWA_COLOR_DEFAULT);
    unsafe {
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_CAPTION_COLOR,
            &cap as *const u32 as *const _,
            std::mem::size_of::<u32>() as u32,
        );
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_TEXT_COLOR,
            &txt as *const u32 as *const _,
            std::mem::size_of::<u32>() as u32,
        );
    }
}

static CUSTOM_BG_BRUSH: Mutex<isize> = Mutex::new(0);

pub fn set_window_background_brush(hwnd: isize, r: u8, g: u8, b: u8) {
    if hwnd == 0 {
        return;
    }
    let hwnd_win = HWND(hwnd as *mut std::ffi::c_void);
    let colorref = COLORREF(((b as u32) << 16) | ((g as u32) << 8) | (r as u32));
    let Ok(mut prev_guard) = CUSTOM_BG_BRUSH.lock() else {
        return;
    };
    unsafe {
        let brush = CreateSolidBrush(colorref);
        if !brush.is_invalid() {
            SetClassLongPtrW(hwnd_win, GCLP_HBRBACKGROUND, brush.0 as isize);
            let _ = InvalidateRect(Some(hwnd_win), None, true);
            if *prev_guard != 0 {
                let _ = DeleteObject(HGDIOBJ(*prev_guard as *mut std::ffi::c_void));
            }
            *prev_guard = brush.0 as isize;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeMap;
    use std::path::PathBuf;

    #[derive(Default)]
    struct InMemoryRegistry {
        keys: BTreeMap<String, BTreeMap<String, String>>,
    }

    impl InMemoryRegistry {
        fn norm_key(k: &str) -> String {
            k.to_ascii_lowercase()
        }
        fn norm_val(v: Option<&str>) -> String {
            v.unwrap_or("").to_ascii_lowercase()
        }
    }

    impl RegistryBackend for InMemoryRegistry {
        fn set_sz(
            &mut self,
            subkey: &str,
            value_name: Option<&str>,
            data: &str,
        ) -> Result<(), String> {
            self.keys
                .entry(Self::norm_key(subkey))
                .or_default()
                .insert(Self::norm_val(value_name), data.to_string());
            Ok(())
        }

        fn get_sz(&self, subkey: &str, value_name: Option<&str>) -> Option<String> {
            self.keys
                .get(&Self::norm_key(subkey))
                .and_then(|vals| vals.get(&Self::norm_val(value_name)))
                .cloned()
        }

        fn has_value(&self, subkey: &str, value_name: &str) -> bool {
            self.get_sz(subkey, Some(value_name)).is_some()
        }

        fn delete_tree(&mut self, subkey: &str) -> Result<(), String> {
            let prefix = Self::norm_key(subkey);
            let child_prefix = format!(r"{prefix}\");
            self.keys
                .retain(|k, _| k != &prefix && !k.starts_with(&child_prefix));
            Ok(())
        }

        fn delete_value(&mut self, subkey: &str, value_name: &str) {
            if let Some(vals) = self.keys.get_mut(&Self::norm_key(subkey)) {
                vals.remove(&Self::norm_val(Some(value_name)));
            }
        }
    }

    #[test]
    fn test_hkcu_association_roundtrip_under_isolated_test_key() {
        let mut reg = InMemoryRegistry::default();
        let test_key = r"Software\Classes";
        let fake_exe = PathBuf::from(r"C:\Apps\GlimpseMD\glimpsemd.exe");

        assert!(!is_registered_with_backend(&reg, test_key, &fake_exe));

        register_with_backend(&mut reg, test_key, &fake_exe).unwrap();
        assert!(is_registered_with_backend(&reg, test_key, &fake_exe));
        for ext in EXTENSIONS {
            assert!(reg.has_value(&format!(r"{test_key}\{ext}\OpenWithProgids"), PROG_ID));
            assert!(reg.has_value(
                &format!(r"{test_key}\Applications\glimpsemd.exe\SupportedTypes"),
                ext
            ));
        }

        // Wrong exe path should report false
        assert!(!is_registered_with_backend(
            &reg,
            test_key,
            Path::new(r"C:\Other\glimpsemd.exe")
        ));

        unregister_with_backend(&mut reg, test_key).unwrap();
        assert!(!is_registered_with_backend(&reg, test_key, &fake_exe));
        for ext in EXTENSIONS {
            assert!(!reg.has_value(&format!(r"{test_key}\{ext}\OpenWithProgids"), PROG_ID));
        }
    }

    #[test]
    fn test_open_external_url_rejects_unsafe_schemes() {
        assert!(open_external_url("javascript:alert(1)").is_err());
        assert!(open_external_url("file:///C:/Windows/win.ini").is_err());
        assert!(open_external_url("cmd.exe").is_err());
        assert!(open_external_url(r"\\server\share\x").is_err());
    }

    #[test]
    fn test_is_system_dark_mode_does_not_panic() {
        let _ = is_system_dark_mode();
    }

    #[test]
    fn test_open_local_file_rejects_unsafe_extensions() {
        let dir = tempfile::TempDir::new().unwrap();
        let bat = dir.path().join("setup.bat");
        let ps1 = dir.path().join("script.ps1");
        let txt = dir.path().join("readme.txt");
        std::fs::write(&bat, "echo hi").unwrap();
        std::fs::write(&ps1, "Write-Host hi").unwrap();
        std::fs::write(&txt, "hello").unwrap();

        assert!(open_local_file(&bat).is_err());
        assert!(open_local_file(&ps1).is_err());
        assert!(open_local_file(Path::new(r"\\server\share\notes.txt")).is_err());
        assert!(open_local_file(&dir.path().join("missing.txt")).is_err());

        let forced_bad = vec!["bat".to_string(), "txt".to_string()];
        assert!(open_local_file_with_policy(&bat, true, &forced_bad).is_err());
        assert!(open_local_file_with_policy(&txt, false, &forced_bad).is_err());
    }
}
