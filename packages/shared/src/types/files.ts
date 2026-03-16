// 파일 추천 타입

export interface FileRecommendation {
    file_id: string;
    file_name: string;
    relevance_score: number;
    entity_type: string;
    uploaded_at: string;
    mime_type: string | null;
    storage_path: string;
}
