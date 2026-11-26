/*
 * lib/transcribe.js - transcription helpers (stub for future implementation).
 *
 * This module will contain the audio transcription logic using Faster-Whisper.
 * Currently provides stub exports that will be implemented in later tickets.
 */

const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawnSync } = require("child_process");

/**
 * Locate the Faster-Whisper binary based on config.
 * @param {Object} config - Configuration object with transcriber settings
 * @returns {string|Error} Path to binary or Error if not found
 */
function findFasterWhisperBinary(config) {
  const { whisperBin, whisper } = config.transcriber || {};

  // Explicit binary path from config
  if (whisperBin && fs.existsSync(whisperBin)) {
    return whisperBin;
  }

  // Try common install locations
  const candidates = [];

  if (process.platform === "win32") {
    const localAppData = process.env.LOCALAPPDATA || "";
    const programFiles = process.env["ProgramFiles"] || "";
    const programFilesX86 = process.env["ProgramFiles(x86)"] || "";

    candidates.push(
      path.join(localAppData, "Faster-Whisper-XXL", "faster-whisper-xxl.exe"),
      path.join(programFiles, "Faster-Whisper-XXL", "faster-whisper-xxl.exe"),
      path.join(
        programFilesX86,
        "Faster-Whisper-XXL",
        "faster-whisper-xxl.exe"
      ),
      path.join(
        localAppData,
        whisper || "Faster-Whisper-XXL",
        "faster-whisper-xxl.exe"
      ),
      path.join(
        programFiles,
        whisper || "Faster-Whisper-XXL",
        "faster-whisper-xxl.exe"
      )
    );
  } else if (process.platform === "darwin") {
    const home = os.homedir();
    candidates.push(
      path.join(
        home,
        "Applications",
        (whisper || "Faster-Whisper-XXL") + ".app",
        "Contents",
        "MacOS",
        "faster-whisper-xxl"
      ),
      "/Applications/" +
        (whisper || "Faster-Whisper-XXL") +
        ".app/Contents/MacOS/faster-whisper-xxl",
      "/usr/local/bin/faster-whisper-xxl"
    );
  } else {
    // Linux
    candidates.push(
      "/usr/local/bin/faster-whisper-xxl",
      "/usr/bin/faster-whisper-xxl",
      path.join(os.homedir(), ".local", "bin", "faster-whisper-xxl")
    );
  }

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }

  return new Error(
    `Faster-Whisper binary not found. Tried: ${candidates.join(", ")}. ` +
      `Set transcriber.whisperBin in config.json to the full path.`
  );
}

/**
 * Pre-check transcription dependencies.
 * @param {Object} config - Configuration object
 * @returns {void|Error} undefined if OK, Error if precheck fails
 */
function precheck(config) {
  const binaryResult = findFasterWhisperBinary(config);

  if (binaryResult instanceof Error) return binaryResult;

  // Check ffmpeg
  const { ffmpegBin } = config.transcriber || {};
  const ffmpeg = ffmpegBin || "ffmpeg";

  try {
    spawnSync(ffmpeg, ["-version"], { encoding: "utf8" });
  } catch {
    return new Error(
      `ffmpeg not found at "${ffmpeg}". Set transcriber.ffmpegBin in config.json.`
    );
  }

  return undefined;
}

/**
 * Build argument list for the transcriber binary.
 * @param {string} audioPath - Path to audio file
 * @param {string} outputDir - Output directory for transcript files
 * @param {string} model - Whisper model name
 * @param {Object} config - Configuration object
 * @returns {Object} Object with args array and output paths
 */
function buildTranscribeArgs(audioPath, outputDir, model, config) {
  const { keepMediaFiles } = config.transcriber || {};
  const baseName = path.basename(audioPath, path.extname(audioPath));
  const txtPath = path.join(outputDir, baseName + ".txt");
  const vttPath = path.join(outputDir, baseName + ".vtt");

  const args = [
    "--model",
    model,
    "--output_format",
    "vtt",
    "--output_dir",
    outputDir,
    "--language",
    "auto",
    audioPath,
  ];

  if (!keepMediaFiles) {
    args.push("--delete_audio");
  }

  return { args, txtPath, vttPath };
}

/**
 * Run the transcriber binary and return output file paths.
 * @param {string} binaryPath - Path to faster-whisper binary
 * @param {Object} argObj - Object with args, txtPath, vttPath from buildTranscribeArgs
 * @returns {Promise<{textPath: string, vttPath: string, lang: string}>}
 */
async function runTranscriber(binaryPath, argObj) {
  return new Promise((resolve, reject) => {
    const proc = require("child_process").spawn(binaryPath, argObj.args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stderr = "";
    proc.stderr.on("data", (d) => (stderr += d.toString()));

    proc.on("close", (code) => {
      if (code !== 0) {
        reject(
          new Error(`Transcriber exited with code ${code}: ${stderr.trim()}`)
        );

        return;
      }

      /*
        The transcriber writes .vtt and .txt files to output_dir
        We need to find them based on the input audio filename
        For now, return placeholder - actual implementation will parse output
      */
      resolve({
        textPath: argObj.txtPath,
        vttPath: argObj.vttPath,
        lang: "auto",
      });
    });

    proc.on("error", (err) => reject(err));
  });
}

module.exports = {
  findFasterWhisperBinary,
  precheck,
  buildTranscribeArgs,
  runTranscriber,
};
