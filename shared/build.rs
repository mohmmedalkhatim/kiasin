use std::env;
use std::fs;
use std::path::PathBuf;

const CRSQLITE_VERSION: &str = "0.16.3";

fn main() {
    let out_dir = PathBuf::from(env::var("OUT_DIR").unwrap());
    let ext_dir = out_dir.join("crsqlite");
    fs::create_dir_all(&ext_dir).ok();

    let (platform, ext) = if cfg!(target_os = "linux") && cfg!(target_arch = "x86_64") {
        ("linux-x86_64", "so")
    } else if cfg!(target_os = "linux") && cfg!(target_arch = "aarch64") {
        ("linux-aarch64", "so")
    } else if cfg!(target_os = "macos") && cfg!(target_arch = "x86_64") {
        ("darwin-x86_64", "dylib")
    } else if cfg!(target_os = "macos") && cfg!(target_arch = "aarch64") {
        ("darwin-aarch64", "dylib")
    } else if cfg!(target_os = "windows") && cfg!(target_arch = "x86_64") {
        ("win-x86_64", "dll")
    } else {
        println!("cargo:warning=cr-sqlite: unsupported platform, extension not bundled");
        return;
    };

    let ext_file = ext_dir.join(format!("crsqlite.{}", ext));

    if ext_file.exists() {
        println!("cargo:rustc-env=CRSQLITE_EXT_PATH={}", ext_file.display());
        return;
    }

    let url = format!(
        "https://github.com/vlcn-io/cr-sqlite/releases/download/v{}/crsqlite-{}.zip",
        CRSQLITE_VERSION, platform
    );

    println!("cargo:warning=Downloading cr-sqlite from {}", url);

    let status = std::process::Command::new("curl")
        .args(["-L", "-o", ext_dir.join("crsqlite.zip").to_str().unwrap(), &url])
        .status();

    if let Ok(s) = status {
        if s.success() {
            let unzip = std::process::Command::new("unzip")
                .args(["-o", ext_dir.join("crsqlite.zip").to_str().unwrap(), "-d", ext_dir.to_str().unwrap()])
                .status();

            if let Ok(u) = unzip {
                if u.success() {
                    // Find the extracted extension file
                    for entry in fs::read_dir(&ext_dir).unwrap().flatten() {
                        let path = entry.path();
                        if path.extension().map(|e| e == ext).unwrap_or(false) {
                            if path != ext_file {
                                fs::rename(&path, &ext_file).ok();
                            }
                            break;
                        }
                    }
                }
            }

            fs::remove_file(ext_dir.join("crsqlite.zip")).ok();
        }
    }

    if ext_file.exists() {
        println!("cargo:rustc-env=CRSQLITE_EXT_PATH={}", ext_file.display());
        println!("cargo:warning=cr-sqlite extension ready at {}", ext_file.display());
    } else {
        println!("cargo:warning=cr-sqlite extension download failed — sync features will not work at runtime");
    }
}
