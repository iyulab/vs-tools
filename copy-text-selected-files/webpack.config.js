//@ts-check
"use strict";

const path = require("path");

/** @type {import('webpack').Configuration} */
const config = {
  // 명시하지 않으면 webpack 이 경고와 함께 production 으로 떨어진다.
  // 게시 빌드는 vscode:prepublish 가 --mode production 으로 덮어쓴다.
  mode: "none",
  target: "node", // VS Code 확장은 Node.js 환경에서 실행된다
  entry: "./src/extension.ts",
  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "extension.js",
    libraryTarget: "commonjs2",
    // WASM 산출물 파일명을 안정적으로 유지
    webassemblyModuleFilename: "[hash].wasm",
    clean: true,
  },
  externals: {
    vscode: "commonjs vscode", // vscode 모듈은 런타임에서 제공되므로 번들 제외
  },
  resolve: {
    extensions: [".ts", ".js", ".wasm"],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        exclude: /node_modules/,
        use: [{ loader: "ts-loader" }],
      },
    ],
  },
  experiments: {
    // bundler-target wasm-bindgen(@iyulab/unpdf·undoc·unhwp)을 빌드 시점에 해석한다.
    asyncWebAssembly: true,
  },
  devtool: "nosources-source-map",
  infrastructureLogging: {
    level: "log",
  },
};

module.exports = config;
