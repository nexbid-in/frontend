export interface CloudinaryUploadSignature {
    signature: string;
    timestamp: number;
    apiKey: string;
    cloudName: string;
    folder: string;
}

/**
 * Uploads an image file directly to Cloudinary using a backend-issued signature.
 */
export async function uploadSignedImageToCloudinary(
    file: File,
    signatureData: CloudinaryUploadSignature,
    fallbackErrorMessage = "Failed to upload image"
): Promise<string> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signatureData.apiKey);
    formData.append("timestamp", signatureData.timestamp.toString());
    formData.append("signature", signatureData.signature);
    formData.append("folder", signatureData.folder);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`,
        {
            method: "POST",
            body: formData,
        }
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || fallbackErrorMessage);
    }

    const data = await response.json();
    return data.secure_url as string;
}
