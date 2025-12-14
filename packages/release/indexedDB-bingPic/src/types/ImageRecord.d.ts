/**
 * IndexedDB 中「图片」对象的最小结构。
 *
 * 只有业务代码实际使用到的字段被声明；若实际记录里还有其它属性，
 * 可以在这里继续扩展（或使用索引签名）。
 */
export interface ImageRecord {
	ssd: string;
	imageContent: ImageContent;
	imageBlob: ImageBlob;
	fullDateString: string;
}

export interface ImageBlob {}

export interface ImageContent {
	Description: string;
	Image: Image;
	Headline: string;
	Title: string;
	Copyright: string;
	SocialGood: string;
	MapLink: MapLink;
	QuickFact: QuickFact;
	TriviaUrl: string;
	BackstageUrl: string;
	TriviaId: string;
}

export interface Image {
	Url: string;
	Wallpaper: string;
	Downloadable: boolean;
}

export interface MapLink {
	Url: string;
	Link: string;
}

export interface QuickFact {
	MainText: string;
	LinkUrl: string;
	LinkText: string;
}
