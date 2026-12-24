/** rehypeプラグインが扱うノード。使う項目だけを定義する */
export type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};
