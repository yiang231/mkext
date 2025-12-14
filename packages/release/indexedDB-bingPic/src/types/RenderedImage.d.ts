/** 每张图片在前端的展示结构 */
export interface RenderedImage {
	/** 通过 Blob 创建的 Object URL */
	url: string;
	/** 用来下载的文件名（包含后缀） */
	filename: string;
	key: string;
}
