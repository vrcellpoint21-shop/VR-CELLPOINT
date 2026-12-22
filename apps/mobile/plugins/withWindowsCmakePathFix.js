const { withAppBuildGradle } = require('expo/config-plugins');

const CMAKE_ARG_BLOCK = `        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=230"
            }
        }`;

const CMAKE_STAGING_BLOCK = `    externalNativeBuild {
        cmake {
            if (org.gradle.internal.os.OperatingSystem.current().isWindows()) {
                buildStagingDirectory = new File(rootDir.toPath().root.toFile(), ".cxx/vr")
            }
        }
    }`;

/**
 * Expo config plugin to prevent Windows MAX_PATH (260-char) CMake/Ninja failures
 * in React Native New Architecture builds by shortening the .cxx staging directory
 * and capping CMake object path length so deep paths are hashed.
 */
function withWindowsCmakePathFix(config) {
  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    if (!contents.includes('CMAKE_OBJECT_PATH_MAX')) {
      contents = contents.replace(
        /(buildConfigField "String", "REACT_NATIVE_RELEASE_LEVEL",[^\r\n]+)/,
        `$1\n\n${CMAKE_ARG_BLOCK}`
      );
    }

    if (!contents.includes('buildStagingDirectory')) {
      contents = contents.replace(
        /(androidResources\s*\{[^}]*\})/,
        `$1\n${CMAKE_STAGING_BLOCK}`
      );
    }

    config.modResults.contents = contents;
    return config;
  });
}

module.exports = withWindowsCmakePathFix;
