import jsQR from 'jsqr';

export interface QRDecodeResult {
  success: boolean;
  payload?: string;
  error?: string;
}

/**
 * Decodes a QR code from an image file.
 */
export async function decodeQRFromFile(file: File): Promise<QRDecodeResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          if (!context) {
            resolve({ success: false, error: 'Failed to create 2D canvas context' });
            return;
          }

          canvas.width = img.width;
          canvas.height = img.height;
          context.drawImage(img, 0, 0, img.width, img.height);

          const imageData = context.getImageData(0, 0, img.width, img.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code) {
            resolve({ success: true, payload: code.data });
          } else {
            resolve({ success: false, error: 'No QR code found in image' });
          }
        } catch (err: any) {
          resolve({ success: false, error: err.message || 'Error decoding QR code' });
        }
      };
      img.onerror = () => {
        resolve({ success: false, error: 'Failed to load image file' });
      };
      img.src = event.target?.result as string;
    };
    reader.onerror = () => {
      resolve({ success: false, error: 'Failed to read file' });
    };
    reader.readAsDataURL(file);
  });
}
