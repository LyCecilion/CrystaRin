// 独立首页可指定额外入口；普通博客和 Node 构建脚本不设置此值。
export const standaloneHome: string | undefined = import.meta.env
	?.STANDALONE_HOME;
export const isStandalone: boolean = Boolean(standaloneHome);
