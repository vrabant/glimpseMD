use crate::util::to_wide_null;
use serde::{Deserialize, Serialize};
use std::ffi::c_void;
use windows::core::{w, PCWSTR};
use windows::Win32::Networking::WinHttp::{
    WinHttpCloseHandle, WinHttpConnect, WinHttpOpen, WinHttpOpenRequest, WinHttpQueryDataAvailable,
    WinHttpQueryHeaders, WinHttpReadData, WinHttpReceiveResponse, WinHttpSendRequest,
    WinHttpSetTimeouts, INTERNET_DEFAULT_HTTPS_PORT, WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
    WINHTTP_ACCESS_TYPE_DEFAULT_PROXY, WINHTTP_FLAG_SECURE, WINHTTP_QUERY_FLAG_NUMBER,
    WINHTTP_QUERY_STATUS_CODE,
};

pub const REPO_OWNER: &str = "vrabant";
pub const REPO_NAME: &str = "glimpseMD";
pub const REPO_URL: &str = "https://github.com/vrabant/glimpseMD";
pub const CURRENT_VERSION: &str = env!("CARGO_PKG_VERSION");

const MAX_RESPONSE_BYTES: usize = 512 * 1024;

#[derive(Debug, Clone, Serialize)]
pub struct UpdateCheckResult {
    pub status: &'static str,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub release_url: Option<String>,
    pub message: String,
}

#[derive(Deserialize)]
struct GitHubRelease {
    tag_name: Option<String>,
    html_url: Option<String>,
}

struct WinHttpHandle(*mut c_void);

impl Drop for WinHttpHandle {
    fn drop(&mut self) {
        if !self.0.is_null() {
            unsafe {
                let _ = WinHttpCloseHandle(self.0);
            }
        }
    }
}

pub fn parse_semver(raw: &str) -> Option<(u64, u64, u64, bool)> {
    let trimmed = raw.trim();
    let no_v = trimmed
        .strip_prefix('v')
        .or_else(|| trimmed.strip_prefix('V'))
        .unwrap_or(trimmed);
    let (core, is_prerelease) = match no_v.split_once('-') {
        Some((c, _pre)) => (c, true),
        None => (no_v, false),
    };
    let mut parts = core.split('.');
    let major = parts.next()?.parse::<u64>().ok()?;
    let minor = parts.next()?.parse::<u64>().ok()?;
    let patch = parts.next()?.parse::<u64>().ok()?;
    if parts.next().is_some() {
        return None;
    }
    Some((major, minor, patch, is_prerelease))
}

pub fn is_newer_version(current: &str, latest: &str) -> bool {
    let Some((cmaj, cmin, cpat, cpre)) = parse_semver(current) else {
        return false;
    };
    let Some((lmaj, lmin, lpat, lpre)) = parse_semver(latest) else {
        return false;
    };
    (lmaj, lmin, lpat, !lpre) > (cmaj, cmin, cpat, !cpre)
}

pub fn parse_github_release_json(body: &str, current_version: &str) -> UpdateCheckResult {
    let Ok(rel) = serde_json::from_str::<GitHubRelease>(body) else {
        return UpdateCheckResult {
            status: "error",
            current_version: current_version.to_string(),
            latest_version: None,
            release_url: None,
            message: "Received unexpected response format from GitHub.".to_string(),
        };
    };

    let Some(tag) = rel.tag_name.filter(|t| !t.trim().is_empty()) else {
        return UpdateCheckResult {
            status: "error",
            current_version: current_version.to_string(),
            latest_version: None,
            release_url: None,
            message: "Latest release tag was missing in GitHub response.".to_string(),
        };
    };

    let release_url = rel
        .html_url
        .filter(|u| u.starts_with("https://github.com/"));

    if is_newer_version(current_version, &tag) {
        UpdateCheckResult {
            status: "update_available",
            current_version: current_version.to_string(),
            latest_version: Some(tag.clone()),
            release_url,
            message: format!("Update available: {tag} (current: v{current_version})."),
        }
    } else {
        UpdateCheckResult {
            status: "up_to_date",
            current_version: current_version.to_string(),
            latest_version: Some(tag),
            release_url,
            message: format!("You are up to date (v{current_version})."),
        }
    }
}

fn fetch_https_json(host: &str, path: &str) -> Result<String, String> {
    let ua = to_wide_null(&format!("GlimpseMD/{CURRENT_VERSION}"));
    let mut raw_session = unsafe {
        WinHttpOpen(
            PCWSTR(ua.as_ptr()),
            WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
            PCWSTR::null(),
            PCWSTR::null(),
            0,
        )
    };
    if raw_session.is_null() {
        raw_session = unsafe {
            WinHttpOpen(
                PCWSTR(ua.as_ptr()),
                WINHTTP_ACCESS_TYPE_DEFAULT_PROXY,
                PCWSTR::null(),
                PCWSTR::null(),
                0,
            )
        };
    }
    if raw_session.is_null() {
        return Err("Unable to initialize WinHTTP session.".to_string());
    }
    let session = WinHttpHandle(raw_session);

    let _ = unsafe { WinHttpSetTimeouts(session.0, 5000, 5000, 5000, 8000) };

    let host_w = to_wide_null(host);
    let raw_conn = unsafe {
        WinHttpConnect(
            session.0,
            PCWSTR(host_w.as_ptr()),
            INTERNET_DEFAULT_HTTPS_PORT,
            0,
        )
    };
    if raw_conn.is_null() {
        return Err("Could not connect to GitHub API.".to_string());
    }
    let conn = WinHttpHandle(raw_conn);

    let path_w = to_wide_null(path);
    let raw_req = unsafe {
        WinHttpOpenRequest(
            conn.0,
            w!("GET"),
            PCWSTR(path_w.as_ptr()),
            PCWSTR::null(),
            PCWSTR::null(),
            std::ptr::null(),
            WINHTTP_FLAG_SECURE,
        )
    };
    if raw_req.is_null() {
        return Err("Could not open HTTPS request.".to_string());
    }
    let req = WinHttpHandle(raw_req);

    let headers: Vec<u16> = "Accept: application/vnd.github+json\r\n"
        .encode_utf16()
        .collect();
    unsafe {
        WinHttpSendRequest(req.0, Some(&headers), None, 0, 0, 0)
            .map_err(|_| "Network request failed (offline or blocked).".to_string())?;
        WinHttpReceiveResponse(req.0, std::ptr::null_mut())
            .map_err(|_| "No response received from GitHub.".to_string())?;
    }

    let mut status_code = 0u32;
    let mut len = std::mem::size_of::<u32>() as u32;
    let mut index = 0u32;
    unsafe {
        WinHttpQueryHeaders(
            req.0,
            WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
            PCWSTR::null(),
            Some(&mut status_code as *mut u32 as *mut c_void),
            &mut len,
            &mut index,
        )
        .map_err(|_| "Failed to read HTTP response status.".to_string())?;
    }

    if status_code == 404 {
        return Err("No published GitHub releases found yet.".to_string());
    }
    if status_code == 403 {
        return Err("GitHub API rate limit reached; try again later.".to_string());
    }
    if status_code != 200 {
        return Err(format!("GitHub returned HTTP {status_code}."));
    }

    let mut body = Vec::new();
    while body.len() < MAX_RESPONSE_BYTES {
        let mut avail = 0u32;
        unsafe {
            WinHttpQueryDataAvailable(req.0, &mut avail)
                .map_err(|_| "Failed while reading response stream.".to_string())?;
        }
        if avail == 0 {
            break;
        }
        let to_read = (avail as usize).min(MAX_RESPONSE_BYTES - body.len());
        let mut chunk = vec![0u8; to_read];
        let mut read = 0u32;
        unsafe {
            WinHttpReadData(
                req.0,
                chunk.as_mut_ptr() as *mut c_void,
                to_read as u32,
                &mut read,
            )
            .map_err(|_| "Failed while reading response body.".to_string())?;
        }
        if read == 0 {
            break;
        }
        body.extend_from_slice(&chunk[..read as usize]);
    }

    String::from_utf8(body).map_err(|_| "Response was not valid UTF-8.".to_string())
}

pub fn check_for_updates() -> UpdateCheckResult {
    check_for_updates_for(REPO_OWNER, REPO_NAME)
}

fn check_for_updates_for(owner: &str, repo: &str) -> UpdateCheckResult {
    if owner == "OWNER" {
        return UpdateCheckResult {
            status: "not_configured",
            current_version: CURRENT_VERSION.to_string(),
            latest_version: None,
            release_url: Some(REPO_URL.to_string()),
            message: "GitHub repository is not configured yet (update REPO_OWNER in src/updater.rs before public release).".to_string(),
        };
    }

    let path = format!("/repos/{owner}/{repo}/releases/latest");
    match fetch_https_json("api.github.com", &path) {
        Ok(body) => parse_github_release_json(&body, CURRENT_VERSION),
        Err(msg) => UpdateCheckResult {
            status: "error",
            current_version: CURRENT_VERSION.to_string(),
            latest_version: None,
            release_url: None,
            message: msg,
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_semver_comparison() {
        assert!(is_newer_version("0.1.0", "v0.2.0"));
        assert!(is_newer_version("0.1.0", "0.1.1"));
        assert!(is_newer_version("0.1.0", "1.0.0"));
        assert!(is_newer_version("0.1.0-beta.1", "0.1.0"));
        assert!(!is_newer_version("0.1.0", "v0.1.0"));
        assert!(!is_newer_version("0.2.0", "v0.1.9"));
        assert!(!is_newer_version("0.1.0", "0.1.0-rc.1"));
        assert!(!is_newer_version("0.1.0", "not-a-version"));
    }

    #[test]
    fn test_parse_github_release_json_update_available_and_up_to_date() {
        let newer = r#"{"tag_name": "v0.2.0", "html_url": "https://github.com/user/glimpsemd/releases/tag/v0.2.0"}"#;
        let res = parse_github_release_json(newer, "0.1.0");
        assert_eq!(res.status, "update_available");
        assert_eq!(res.latest_version.as_deref(), Some("v0.2.0"));
        assert_eq!(
            res.release_url.as_deref(),
            Some("https://github.com/user/glimpsemd/releases/tag/v0.2.0")
        );

        let same = r#"{"tag_name": "v0.1.0", "html_url": "https://github.com/user/glimpsemd/releases/tag/v0.1.0"}"#;
        let res_same = parse_github_release_json(same, "0.1.0");
        assert_eq!(res_same.status, "up_to_date");

        let bad = parse_github_release_json("{}", "0.1.0");
        assert_eq!(bad.status, "error");
    }

    #[test]
    fn test_check_for_updates_when_owner_placeholder_does_no_network() {
        let res = check_for_updates_for("OWNER", REPO_NAME);
        assert_eq!(res.status, "not_configured");
        assert_eq!(REPO_OWNER, "vrabant");
        assert_eq!(REPO_NAME, "glimpseMD");
        assert_eq!(REPO_URL, "https://github.com/vrabant/glimpseMD");
    }
}
