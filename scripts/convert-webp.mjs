#!/usr/bin/env node

import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import sharp from "sharp";

const usage = `
把 PNG、JPG 或其他常见图片转换为 WebP。

用法：
  npm run image:webp -- <输入图片> [参数]

参数：
  --output <路径>       输出文件；默认 public/images/<原文件名>.webp
  --width <像素>        输出宽度；只写宽度时按比例缩放
  --height <像素>       输出高度；只写高度时按比例缩放
  --quality <1-100>     WebP 质量；默认 82
  --fit <模式>          同时设置宽高时的缩放方式：cover、contain、fill、inside、outside
                        默认 cover
  --position <位置>     cover 裁切焦点：centre、north、south、east、west 等
                        默认 centre
  --allow-enlarge       允许放大小图；默认只缩小、不放大
  --help                显示帮助

示例：
  npm run image:webp -- tmp/cover.png
  npm run image:webp -- tmp/cover.jpg --output public/images/cover.webp --width 1400 --height 800 --quality 82
`;

const argv = process.argv.slice(2);
if (argv.length === 0 || argv.includes("--help")) {
  console.log(usage.trim());
  process.exit(argv.length === 0 ? 1 : 0);
}

const inputArg = argv.shift();
const options = {
  output: undefined,
  width: undefined,
  height: undefined,
  quality: 82,
  fit: "cover",
  position: "centre",
  withoutEnlargement: true,
};

const readValue = (flag, inlineValue) => {
  const value = inlineValue ?? argv.shift();
  if (!value || value.startsWith("--")) throw new Error(`${flag} 后面缺少参数值。`);
  return value;
};

const readInteger = (flag, value, min, max = Number.MAX_SAFE_INTEGER) => {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new Error(`${flag} 必须是 ${min} 到 ${max} 之间的整数。`);
  }
  return number;
};

while (argv.length > 0) {
  const token = argv.shift();
  const equalsAt = token.indexOf("=");
  const flag = equalsAt === -1 ? token : token.slice(0, equalsAt);
  const inlineValue = equalsAt === -1 ? undefined : token.slice(equalsAt + 1);

  switch (flag) {
    case "--output":
      options.output = readValue(flag, inlineValue);
      break;
    case "--width":
      options.width = readInteger(flag, readValue(flag, inlineValue), 1);
      break;
    case "--height":
      options.height = readInteger(flag, readValue(flag, inlineValue), 1);
      break;
    case "--quality":
      options.quality = readInteger(flag, readValue(flag, inlineValue), 1, 100);
      break;
    case "--fit":
      options.fit = readValue(flag, inlineValue);
      break;
    case "--position":
      options.position = readValue(flag, inlineValue);
      break;
    case "--allow-enlarge":
      options.withoutEnlargement = false;
      break;
    default:
      throw new Error(`无法识别参数：${token}\n\n${usage.trim()}`);
  }
}

const allowedFits = new Set(["cover", "contain", "fill", "inside", "outside"]);
if (!allowedFits.has(options.fit)) {
  throw new Error(`--fit 仅支持 ${[...allowedFits].join("、")}。`);
}

const inputPath = path.resolve(inputArg);
const defaultName = `${path.parse(inputPath).name}.webp`;
const outputPath = path.resolve(options.output ?? path.join("public", "images", defaultName));

if (inputPath === outputPath) {
  throw new Error("输入和输出不能是同一个文件；请使用 --output 指定另一个路径。");
}

await stat(inputPath).catch(() => {
  throw new Error(`找不到输入图片：${inputArg}`);
});

await mkdir(path.dirname(outputPath), { recursive: true });

let image = sharp(inputPath).rotate();
if (options.width || options.height) {
  image = image.resize({
    width: options.width,
    height: options.height,
    fit: options.fit,
    position: options.position,
    withoutEnlargement: options.withoutEnlargement,
  });
}

const result = await image.webp({ quality: options.quality }).toFile(outputPath);
const relativeOutput = path.relative(process.cwd(), outputPath) || outputPath;

console.log(`已生成：${relativeOutput}`);
console.log(`尺寸：${result.width} × ${result.height}px`);
console.log(`大小：${Math.round(result.size / 1024)} KB · WebP quality ${options.quality}`);
