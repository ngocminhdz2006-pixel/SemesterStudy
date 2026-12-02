import path from "node:path";
import mammoth from "mammoth";
import { marked } from "marked";
import { extractText } from "unpdf";
import { DomainError } from "@/lib/api-helpers";
import { MAX_UPLOAD_SIZE_BYTES } from "@/lib/validation";

export type LessonImportFormat = "pdf" | "docx" | "md" | "txt";

export interface LessonImportResult {
  format: LessonImportFormat;
  inferredMimeType: string;
  html: string;
  suggestedTitle: string;
  warnings: string[];
  stats: {
    characterCount: number;
    pageCount?: number;
  };
}

const EXTENSION_TO_FORMAT: Record<string, LessonImportFormat> = {
  ".pdf": "pdf",
  ".docx": "docx",
  ".md": "md",
  ".markdown": "md",
  ".txt": "txt",
};

const MIME_TO_FORMAT: Record<string, LessonImportFormat> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "text/markdown": "md",
  "text/x-markdown": "md",
  "text/plain": "txt",
};

const FORMAT_TO_MIME: Record<LessonImportFormat, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  md: "text/markdown",
  txt: "text/plain",
};

export function resolveImportFormat(
  fileName: string,
  mimeType: string
): { format: LessonImportFormat; inferredMimeType: string } {
  const ext = path.extname(fileName || "").toLowerCase();
  const normalizedMime = (mimeType || "").split(";")[0].trim().toLowerCase();

  const format = EXTENSION_TO_FORMAT[ext] ?? MIME_TO_FORMAT[normalizedMime];
  if (!format) {
    throw new DomainError(
      400,
      "Định dạng tệp chưa được hỗ trợ để trích xuất nội dung. Vui lòng dùng .pdf, .docx, .md hoặc .txt."
    );
  }

  return {
    format,
    inferredMimeType: FORMAT_TO_MIME[format],
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeImportedHtml(rawHtml: string): {
  html: string;
  strippedImageCount: number;
  hadTable: boolean;
} {
  let html = rawHtml;
  let strippedImageCount = 0;
  const hadTable = /<table[\s>]/i.test(html);

  // Strip dangerous executable/embedded blocks completely
  html = html.replace(
    /<(script|style|iframe|object|embed|noscript|svg|form)[^>]*>[\s\S]*?<\/\1>/gi,
    ""
  );
  html = html.replace(/<(script|iframe|object|embed|link|meta)[^>]*\/?>/gi, "");

  // Count and remove inline images so base64 blobs do not bloat Tiptap JSON
  html = html.replace(/<img\b[^>]*>/gi, () => {
    strippedImageCount += 1;
    return "";
  });

  // Convert HTML table rows cleanly into readable paragraphs compatible with StarterKit
  if (hadTable) {
    html = html
      .replace(/<table[^>]*>/gi, "")
      .replace(/<\/table>/gi, "")
      .replace(/<t(?:head|body|foot)[^>]*>/gi, "")
      .replace(/<\/t(?:head|body|foot)>/gi, "")
      .replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (_m, rowInner: string) => {
        const cells = Array.from(
          rowInner.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)
        )
          .map((match) => stripTags(match[1]))
          .filter(Boolean);
        return cells.length > 0 ? `<p>${escapeHtml(cells.join(" | "))}</p>` : "";
      });
  }

  // Strip inline event handlers and unsafe URL schemes
  html = html.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  html = html.replace(
    /\s(href|src)\s*=\s*(?:"\s*(?:javascript:|vbscript:|data:text\/html)[^"]*"|'\s*(?:javascript:|vbscript:|data:text\/html)[^']*')/gi,
    ""
  );

  // Collapse completely empty paragraphs/list items
  html = html
    .replace(/<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "")
    .replace(/<li>(?:\s|&nbsp;|<br\s*\/?>)*<\/li>/gi, "")
    .trim();

  return { html, strippedImageCount, hadTable };
}

function isLikelyStandalonePageMarker(line: string): boolean {
  const t = line.trim();
  if (!t) return true;
  if (/^(?:page|trang)\s*\d+(?:\s*\/\s*\d+)?$/i.test(t)) return true;
  if (/^[-–—]?\s*\d{1,4}\s*[-–—]?$/.test(t)) return true;
  if (/^\d{1,3}\s*\/\s*\d{1,3}$/.test(t)) return true;
  return false;
}

function isBulletLine(line: string): string | null {
  const match = line.match(/^(?:[•●◦▪‣–—*+\-])\s+(.+)$/);
  return match ? match[1].trim() : null;
}

function isOrderedLine(line: string): string | null {
  const match = line.match(/^(?:\(?\d{1,3}\)?[.)])\s+(.+)$/);
  return match ? match[1].trim() : null;
}

function isLikelyHeadingLine(line: string): { level: 2 | 3; text: string } | null {
  const t = line.trim();
  if (t.length < 3 || t.length > 95) return null;

  // Explicit Vietnamese/English module/section markers
  if (/^(?:chương|phần|bài|chapter|module|unit|section)\s+[\dIVXLCDM]+/i.test(t)) {
    return { level: 2, text: t };
  }
  if (/^[IVXLCDM]+\.\s+\S+/.test(t) && !/[.!?]$/.test(t)) {
    return { level: 2, text: t };
  }

  // Short uppercase title without terminal sentence punctuation
  const lettersOnly = t.replace(/[^A-Za-zÀ-ỹ]/g, "");
  if (
    lettersOnly.length >= 4 &&
    lettersOnly === lettersOnly.toUpperCase() &&
    !/[.!?,;:]$/.test(t)
  ) {
    return { level: 3, text: t };
  }

  return null;
}

function endsSentence(line: string): boolean {
  return /[.!?:;…»”")]$/.test(line.trim());
}

/**
 * Converts extracted plain text (e.g. from PDF or TXT) into clean HTML
 * by joining wrapped lines mid-sentence and preserving headings & lists.
 */
export function normalizePlainTextToHtml(rawText: string): string {
  const lines = rawText
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .split("\n");

  const blocks: string[] = [];
  let paragraphLines: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    let combined = "";
    for (const part of paragraphLines) {
      if (!combined) {
        combined = part;
      } else if (combined.endsWith("-") && /^[a-zà-ỹ]/i.test(part)) {
        // Re-join hyphenated word broken at line end
        combined = combined.slice(0, -1) + part;
      } else {
        combined += ` ${part}`;
      }
    }
    blocks.push(`<p>${escapeHtml(combined)}</p>`);
    paragraphLines = [];
  };

  const flushList = () => {
    if (!listType || listItems.length === 0) {
      listType = null;
      listItems = [];
      return;
    }
    const tag = listType;
    const itemsHtml = listItems
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
    blocks.push(`<${tag}>${itemsHtml}</${tag}>`);
    listType = null;
    listItems = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    if (isLikelyStandalonePageMarker(trimmed)) {
      continue;
    }

    const bulletContent = isBulletLine(trimmed);
    if (bulletContent !== null) {
      flushParagraph();
      if (listType === "ol") flushList();
      listType = "ul";
      listItems.push(bulletContent);
      continue;
    }

    const orderedContent = isOrderedLine(trimmed);
    if (orderedContent !== null) {
      // Treat numbered item as ordered list unless inside clear paragraph wait-state
      flushParagraph();
      if (listType === "ul") flushList();
      listType = "ol";
      listItems.push(orderedContent);
      continue;
    }

    const heading = isLikelyHeadingLine(trimmed);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push(`<h${heading.level}>${escapeHtml(heading.text)}</h${heading.level}>`);
      continue;
    }

    // Continuation of an active list item if previous item didn't finish a sentence
    if (listType && listItems.length > 0 && !endsSentence(listItems[listItems.length - 1])) {
      listItems[listItems.length - 1] += ` ${trimmed}`;
      continue;
    }

    flushList();

    if (
      paragraphLines.length > 0 &&
      endsSentence(paragraphLines[paragraphLines.length - 1]) &&
      trimmed.length < 70 &&
      !endsSentence(trimmed)
    ) {
      // Likely a short standalone line / sub-caption after a completed sentence
      flushParagraph();
    }

    paragraphLines.push(trimmed);
  }

  flushParagraph();
  flushList();

  return blocks.join("\n") || "<p></p>";
}

export function extractSuggestedTitle(html: string, fallbackFileName: string): string {
  const headingMatch = html.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
  if (headingMatch) {
    const headingText = stripTags(headingMatch[1]);
    if (headingText.length >= 3 && headingText.length <= 140) {
      return headingText;
    }
  }

  const firstParagraphMatch = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (firstParagraphMatch) {
    const firstText = stripTags(firstParagraphMatch[1]);
    if (firstText.length >= 3 && firstText.length <= 100) {
      return firstText;
    }
  }

  const base = path.basename(fallbackFileName, path.extname(fallbackFileName));
  return base.replace(/[_-]+/g, " ").trim().slice(0, 120) || "Bài học mới";
}

export async function importLessonFromBuffer(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
}): Promise<LessonImportResult> {
  if (!params.buffer || params.buffer.length === 0) {
    throw new DomainError(400, "Tệp tải lên đang rỗng.");
  }
  if (params.buffer.length > MAX_UPLOAD_SIZE_BYTES) {
    throw new DomainError(400, "Dung lượng tệp không được vượt quá 15 MB.");
  }

  const { format, inferredMimeType } = resolveImportFormat(
    params.fileName,
    params.mimeType
  );
  const warnings: string[] = [];
  let rawHtml = "";
  let pageCount: number | undefined;

  if (format === "pdf") {
    const extracted = await extractText(new Uint8Array(params.buffer), {
      mergePages: false,
    });
    pageCount = extracted.totalPages;
    const pagesText = Array.isArray(extracted.text)
      ? extracted.text.join("\n\n")
      : String(extracted.text ?? "");
    const cleanCharCount = pagesText.replace(/\s+/g, "").length;

    if (cleanCharCount < 20) {
      warnings.push(
        "Tệp PDF hầu như không có lớp chữ (có thể là file scan hoặc ảnh). Hãy bật chế độ 'Nhúng PDF gốc làm nội dung chính' bên dưới để học viên đọc trực tiếp slide/tài liệu."
      );
      rawHtml =
        "<p><em>Tài liệu PDF này chủ yếu là hình ảnh/scan nên không trích xuất được văn bản tự động. Bạn có thể chọn tệp này ở mục 'PDF gốc hiển thị trực tiếp' bên dưới hoặc nhập tóm tắt bổ sung tại đây.</em></p>";
    } else {
      rawHtml = normalizePlainTextToHtml(pagesText);
      warnings.push(
        "Đã tự động nối dòng bị ngắt và chuẩn hóa đoạn/danh sách từ PDF. Vui lòng rà soát lại công thức hoặc bảng biểu (nếu có) trước khi xuất bản."
      );
    }
  } else if (format === "docx") {
    const result = await mammoth.convertToHtml(
      { buffer: params.buffer },
      { ignoreEmptyParagraphs: true }
    );
    rawHtml = result.value || "<p></p>";
    if (result.messages.some((m) => m.type === "warning")) {
      warnings.push(
        "Một số định dạng phức tạp trong Word (như textbox/chú thích đặc biệt) có thể đã được đơn giản hóa."
      );
    }
  } else if (format === "md") {
    const mdText = params.buffer.toString("utf-8");
    rawHtml = marked.parse(mdText, { async: false, gfm: true, breaks: false });
  } else {
    const txtText = params.buffer.toString("utf-8");
    rawHtml = normalizePlainTextToHtml(txtText);
  }

  const sanitized = sanitizeImportedHtml(rawHtml);
  if (sanitized.strippedImageCount > 0) {
    warnings.push(
      `Đã bỏ qua ${sanitized.strippedImageCount} hình ảnh nhúng trong tài liệu để giữ nhẹ nội dung soạn thảo. Bạn có thể tích chọn 'Lưu tệp gốc vào thư viện' để đính kèm bản gốc.`
    );
  }
  if (sanitized.hadTable) {
    warnings.push(
      "Bảng biểu trong tài liệu đã được chuyển thành các dòng văn bản phân cách bởi dấu '|' để tương thích trình soạn thảo."
    );
  }

  const finalHtml = sanitized.html || "<p></p>";
  const plainCharCount = stripTags(finalHtml).length;

  return {
    format,
    inferredMimeType,
    html: finalHtml,
    suggestedTitle: extractSuggestedTitle(finalHtml, params.fileName),
    warnings,
    stats: {
      characterCount: plainCharCount,
      pageCount,
    },
  };
}
