export type CopyToClipboardOptionsType = { text: string; onSuccess?: VoidFunction };

export class Clipboard {
  static async copy(options: CopyToClipboardOptionsType) {
    if (!navigator.clipboard) return;

    await navigator.clipboard.writeText(options.text);
    options.onSuccess?.();
  }
}
