import CryptoJS from "crypto-js";
export const Encryption = ({
  Value,
  secretKey = process.env.ENCRYPTION_KEY,
}) => {
  const data = typeof Value === "string" ? Value : JSON.stringify(Value);
  return CryptoJS.AES.encrypt(data, secretKey).toString();
};

export const Decryption = ({
  cipher,
  secretKey = process.env.ENCRYPTION_KEY,
}) => {
  if (!cipher) return "";
  try {
    const bytes = CryptoJS.AES.decrypt(cipher, secretKey);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);

    try {
      return JSON.parse(decrypted);
    } catch {
      return decrypted;
    }
  } catch (err) {
    console.error("❌ Error decrypting:", err.message);
    return "";
  }
};
