/** 웹 미리보기에는 앱 전용 파일 저장소가 없어 PDF 기능을 숨긴다 */
export const supported = false;
export const voucherFiles = { all: async () => ({}), attach: async () => {}, detach: async () => {} };
export const pickPdfs = async () => [];
export const openPdf = async () => {};
export const sharePdf = async () => {};
