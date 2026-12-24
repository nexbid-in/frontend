export interface PendingTicketAttachment {
    id: string;
    file: File;
    previewUrl: string;
}

export function revokeTicketAttachmentPreviews(
    items: PendingTicketAttachment[]
): void {
    items.forEach((item) => {
        if (item.previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(item.previewUrl);
        }
    });
}

export function removeTicketAttachment(
    items: PendingTicketAttachment[],
    id: string
): PendingTicketAttachment[] {
    const target = items.find((item) => item.id === id);
    if (target) {
        revokeTicketAttachmentPreviews([target]);
    }
    return items.filter((item) => item.id !== id);
}
