import { create } from "zustand";
import { api } from "../services/api";
import type { BookConfig, BookProject, PageData, TypographySettings } from "../types/book";

export const GRADE_OPTIONS: string[] = Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`);

export const SUBJECT_OPTIONS: string[] = [
  "English",
  "Mathematics",
  "Abacus",
  "Science",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "Social Science",
  "History",
  "Geography",
  "General Knowledge",
];

export const createDefaultTypography = (
  grade = "Grade 1",
  headingFont = "Fredoka",
  bodyFont = "Andika"
): TypographySettings => {
  const gNum = parseInt(grade.replace(/\D/g, ""), 10) || 1;
  const bodyPt = gNum <= 2 ? 13.5 : gNum <= 4 ? 12.5 : gNum <= 6 ? 11.5 : 11;
  return {
    cover_title: { font_family: headingFont, font_size: 30, font_weight: "700", line_height: 1.15, letter_spacing: -0.01, text_align: "center", paragraph_spacing_mm: 3 },
    cover_subtitle: { font_family: bodyFont, font_size: 14, font_weight: "700", line_height: 1.35, letter_spacing: 0, text_align: "center", paragraph_spacing_mm: 3 },
    cover_meta: { font_family: headingFont, font_size: 12, font_weight: "600", line_height: 1.25, letter_spacing: 0.02, text_align: "center", paragraph_spacing_mm: 2 },
    cover_author: { font_family: bodyFont, font_size: 10.5, font_weight: "normal", line_height: 1.3, letter_spacing: 0.01, text_align: "center", paragraph_spacing_mm: 2 },
    chapter_title: { font_family: headingFont, font_size: 26, font_weight: "700", line_height: 1.18, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 2.5 },
    section_heading: { font_family: bodyFont, font_size: 16.5, font_weight: "700", line_height: 1.3, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 2 },
    subheading: { font_family: bodyFont, font_size: 14.5, font_weight: "700", line_height: 1.35, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 1.5 },
    body: { font_family: bodyFont, font_size: bodyPt, font_weight: "normal", line_height: 1.48, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 2.5 },
    paragraph: { font_family: bodyFont, font_size: bodyPt, font_weight: "normal", line_height: 1.48, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 2.5 },
    bullet_list: { font_family: bodyFont, font_size: bodyPt, font_weight: "normal", line_height: 1.48, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 1.8 },
    numbered_list: { font_family: bodyFont, font_size: bodyPt, font_weight: "normal", line_height: 1.48, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 1.8 },
    question: { font_family: bodyFont, font_size: bodyPt, font_weight: "700", line_height: 1.45, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 2 },
    answer: { font_family: bodyFont, font_size: Math.max(10.5, bodyPt - 1), font_weight: "normal", line_height: 1.42, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 1.5 },
    math_expression: { font_family: headingFont, font_size: bodyPt + 0.5, font_weight: "700", line_height: 1.45, letter_spacing: 0.02, text_align: "left", paragraph_spacing_mm: 2 },
    definition: { font_family: bodyFont, font_size: Math.max(10.5, bodyPt - 1), font_weight: "normal", line_height: 1.45, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 1.8 },
    activity: { font_family: bodyFont, font_size: bodyPt, font_weight: "normal", line_height: 1.45, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 2 },
    caption: { font_family: bodyFont, font_size: 9.5, font_weight: "normal", line_height: 1.35, letter_spacing: 0.01, text_align: "center", paragraph_spacing_mm: 1.5 },
    table: { font_family: bodyFont, font_size: Math.max(10.5, bodyPt - 1), font_weight: "normal", line_height: 1.35, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 1.8 },
    header: { font_family: headingFont, font_size: 10, font_weight: "600", line_height: 1.25, letter_spacing: 0.02, text_align: "left", paragraph_spacing_mm: 1 },
    footer: { font_family: bodyFont, font_size: 9, font_weight: "normal", line_height: 1.35, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 1 },
    page_number: { font_family: headingFont, font_size: 13, font_weight: "700", line_height: 1.1, letter_spacing: 0.01, text_align: "center", paragraph_spacing_mm: 0 },
    toc: { font_family: bodyFont, font_size: bodyPt, font_weight: "700", line_height: 1.45, letter_spacing: 0, text_align: "left", paragraph_spacing_mm: 2 },
  };
};

interface BookState {
  books: BookProject[];
  currentBook: BookProject | null;
  pages: PageData[];
  loading: boolean;
  error: string | null;
  fetchBooks: () => Promise<void>;
  selectBook: (bookId: string) => Promise<void>;
  createBook: (payload: {
    config: BookConfig;
    input_mode: BookProject["input_mode"];
    prompt_text: string;
    script_text: string;
  }) => Promise<BookProject>;
  deleteBook: (bookId: string) => Promise<void>;
  clearError: () => void;
}

export const defaultBookConfig = (): BookConfig => ({
  title: "",
  subtitle: "",
  author: "AI Educational Book Studio",
  publisher: "AI Educational Book Studio",
  subject: "Science",
  topic: "",
  age_group: "auto",
  grade: "Grade 3",
  language: "English",
  page_count: 0,
  page_size: "A4",
  dimensions: {
    width_mm: 210,
    height_mm: 297,
    orientation: "portrait",
    margin_top_mm: 16,
    margin_bottom_mm: 16,
    margin_inner_mm: 18,
    margin_outer_mm: 16,
  },
  theme_id: "nature_workbook",
  cover_style: "modern_bold",
  illustration_style: "Friendly educational illustrations",
  heading_font: "Fredoka",
  heading_font_size: 16.5,
  heading_font_weight: "700",
  body_font: "Andika",
  body_font_size: 13.5,
  body_font_weight: "normal",
  primary_color: "#1B7F5C",
  secondary_color: "#F59E0B",
  complexity: "age_appropriate",
  answers_in_separate_section: true,
  exclude_cover_numbering: true,
  ai_provider: "auto",
  image_provider: "auto",
  border_style: "classic_double",
  border_enabled: true,
  image_shape: "rounded",
  text_alignment: "left",
  layout_preference: "auto",
  header_strip_style: "auto",
  activity_number_style: "square",
  page_number_style: "square",
  card_style: "left_accent",
  typography: createDefaultTypography("Grade 1", "Fredoka", "Andika"),
  logo: {
    enabled: true,
    mode: "auto",
    position: "footer",
    show_on_cover: true,
    show_on_interior: true,
    custom_logo_path: "",
    height_mm: 9.0,
  },
});

export const useBookStore = create<BookState>((set, get) => ({
  books: [],
  currentBook: null,
  pages: [],
  loading: false,
  error: null,

  fetchBooks: async () => {
    set({ loading: true, error: null });
    try {
      const books = await api.listBooks();
      set({ books, loading: false });
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  selectBook: async (bookId: string) => {
    set({ loading: true, error: null });
    try {
      const book = await api.getBook(bookId);
      set({ currentBook: book, loading: false });
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  createBook: async (payload) => {
    set({ loading: true, error: null });
    try {
      const book = await api.createBook(payload);
      set({
        books: [book, ...get().books],
        currentBook: book,
        loading: false,
      });
      return book;
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
      throw e;
    }
  },

  deleteBook: async (bookId: string) => {
    set({ loading: true, error: null });
    try {
      await api.deleteBook(bookId);
      set({
        books: get().books.filter((b) => b.book_id !== bookId),
        currentBook: get().currentBook?.book_id === bookId ? null : get().currentBook,
        loading: false,
      });
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
