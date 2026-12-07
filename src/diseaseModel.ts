export interface DiseasePrediction {
  disease: string;
  confidence: string;
  advice: string;
  mode: string;
}

export function analyzeRgbPixels(
  data: Uint8Array,
  width: number,
  height: number,
  mode = "Image analysis demo"
): DiseasePrediction {
  const totalPixels = width * height;
  if (totalPixels === 0 || data.length === 0) {
    return {
      disease: "Image could not be analysed",
      confidence: "0%",
      advice: "Please upload a clear JPG/PNG leaf image.",
      mode,
    };
  }

  let leafPixels = 0;
  let greenCount = 0;
  let yellowCount = 0;
  let brownCount = 0;
  let darkCount = 0;
  let mildewCount = 0;

  let lumaSum = 0;
  let lumaSqSum = 0;

  for (let i = 0; i < data.length; i += 3) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    lumaSum += luma;
    lumaSqSum += luma * luma;

    const brightness = (r + g + b) / 3.0;
    const maxc = Math.max(r, g, b);
    const minc = Math.min(r, g, b);
    const saturation = (maxc - minc) / Math.max(maxc, 1);

    const isCandidateLeaf = saturation > 0.12 && brightness > 25 && brightness < 245;
    if (isCandidateLeaf) {
      leafPixels++;
      if (g > r * 1.06 && g > b * 1.04) greenCount++;
      if (r > 105 && g > 95 && b < 125 && Math.abs(r - g) < 85) yellowCount++;
      if (r > 55 && g > 30 && b < 105 && r >= g * 0.75 && g >= b * 0.75) brownCount++;
      if (brightness < 72 && saturation > 0.18) darkCount++;
      if (brightness > 180 && saturation < 0.2) mildewCount++;
    }
  }

  const meanLuma = lumaSum / totalPixels;
  const variance = Math.max(0, lumaSqSum / totalPixels - meanLuma * meanLuma);
  const contrast = Math.sqrt(variance);

  const safeLeafPixels = Math.max(1, leafPixels);
  const leafRatio = safeLeafPixels / totalPixels;
  const greenRatio = greenCount / safeLeafPixels;
  const yellowRatio = yellowCount / safeLeafPixels;
  const brownRatio = brownCount / safeLeafPixels;
  const darkRatio = darkCount / safeLeafPixels;
  const mildewRatio = mildewCount / safeLeafPixels;

  let disease = "Basic visual check completed";
  let confidence = "Demo confidence: 58%";
  let advice =
    "No strong disease pattern was detected. For accurate disease identification, train and connect a dedicated CNN model.";

  if (leafRatio < 0.03) {
    disease = "Leaf not clearly detected";
    confidence = "Low";
    advice = "Please upload a close-up photo of one leaf against a plain background with good lighting.";
  } else if (contrast < 18) {
    disease = "Image is too blurred for reliable checking";
    confidence = "Low";
    advice = "Retake the leaf photo in better light and keep the camera steady.";
  } else if (yellowRatio > 0.18 && greenRatio < 0.5) {
    disease = "Yellowing leaf symptom";
    confidence = "Demo confidence: 68%";
    advice =
      "Yellowing is commonly caused by overwatering, low sunlight, or nutrient deficiency. Check drainage and water only when top soil is dry.";
  } else if (brownRatio > 0.06 || darkRatio > 0.06) {
    disease = "Possible fungal leaf spot or blight symptom";
    confidence = "Demo confidence: 72%";
    advice =
      "Remove infected leaves, avoid spraying water on leaves, improve airflow, and keep the plant away from other plants for a few days.";
  } else if (mildewRatio > 0.22 && greenRatio < 0.3) {
    disease = "Possible powdery mildew or pale fungal growth";
    confidence = "Demo confidence: 66%";
    advice =
      "Wipe affected leaves gently, improve ventilation, avoid overcrowding, and do not keep leaves wet overnight.";
  } else if (greenRatio > 0.35 && brownRatio < 0.08 && yellowRatio < 0.16) {
    disease = "Leaf looks mostly healthy";
    confidence = "Demo confidence: 75%";
    advice = "The uploaded leaf appears mostly healthy. Continue proper watering, sunlight, and monthly observation.";
  }

  return {
    disease,
    confidence,
    advice,
    mode,
  };
}

export async function predictLeafDisease(input: string | Buffer): Promise<DiseasePrediction> {
  const sharpModule = await import("sharp");
  const sharp = sharpModule.default;
  const { data, info } = await sharp(input)
    .resize(480, 480, { fit: "inside", withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return analyzeRgbPixels(data, info.width, info.height, "Image analysis demo");
}
