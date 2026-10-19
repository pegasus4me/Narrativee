export interface AdReference {
  id: string;
  advertiser: string;
  text: string;
  imageUrl: string | null;
  videoUrl: string | null;
  sourceUrl: string;
  active: boolean;
}

export class AdReferenceError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
