export const parsePositiveInt = (rawValue, fieldName = "id") => {
  if (typeof rawValue === "number") {
    if (
      !Number.isInteger(rawValue) ||
      rawValue <= 0 ||
      rawValue > Number.MAX_SAFE_INTEGER
    ) {
      throw new Error(`Invalid ${fieldName}`);
    }
    return rawValue;
  }

  if (typeof rawValue !== "string") {
    throw new Error(`Invalid ${fieldName}`);
  }

  const trimmed = rawValue.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new Error(`Invalid ${fieldName}`);
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid ${fieldName}`);
  }

  return parsed;
};

export const tryParsePositiveInt = (rawValue) => {
  try {
    return parsePositiveInt(rawValue);
  } catch {
    return null;
  }
};
