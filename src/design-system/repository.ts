const REPOSITORY_BLOB_URL = "https://github.com/KJR020/kjr020-blog/blob/main";

/** リポジトリ内のパスから、mainブランチの最新ファイルを開くURLを作る */
export function toRepositoryFileUrl(path: string): string {
  return `${REPOSITORY_BLOB_URL}/${encodeURI(path)}`;
}
