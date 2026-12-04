export interface GalleryImage {
  id?: string;
  src: string;
  /** The same picture drawn for the dark theme, such as a diagram. */
  srcDark?: string;
  /** In a case study's figures: full width, at its own shape. */
  wide?: boolean;
  alt: string;
  description?: string;
  credit?: string;
  source?: string;
  date?: string;
  /**
   * The picture's size in pixels. Leave these out for anything in public/:
   * its size is measured and recorded automatically (see image-size.ts).
   * Only needed for a picture hosted elsewhere.
   */
  width?: number;
  height?: number;
}
