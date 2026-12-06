export type EditOp = 'edit' | 'inpaint' | 'upscale' | 'removebg' | 'outpaint' | 'variation';

/**
 * Turn an edit op + free-text instruction into a concrete Gemini instruction.
 * Edits ALWAYS frame the request as "transform the provided image" — a raw
 * scene prompt with a reference image confuses the 2.5-flash model into a
 * text-to-image read and it declines (IMAGE_OTHER). Explicit editing framing
 * keeps it on the image-editing path.
 */
export const EDIT_INSTRUCTION: Record<EditOp, (instruction: string) => string> = {
  edit: (i) =>
    i
      ? `Using the provided image as the starting point, transform it as follows: ${i}. Keep it coherent and return an edited image.`
      : 'Edit the provided image as described, keeping everything else unchanged. Return an edited image.',
  inpaint: (i) =>
    i
      ? `Edit the provided image: naturally repaint the described area to match the surrounding image — ${i}. Return an edited image.`
      : 'Edit the provided image: naturally fill in / repaint the described area, matching the surrounding image. Return an edited image.',
  outpaint: (i) =>
    i
      ? `Extend the provided image outward, keeping the existing style consistent. ${i}. Return an edited image.`
      : 'Extend the provided image outward, keeping the existing style consistent. Return an edited image.',
  variation: () =>
    'Using the provided image, create a fresh variation — same subject and style, new composition. Return an image.',
  upscale: () =>
    'Enhance the provided image to a higher resolution with sharper detail. Do not change the content. Return the enhanced image.',
  removebg: () =>
    'Edit the provided image: remove the background and place the subject on a clean solid white background. Return the edited image.',
};
