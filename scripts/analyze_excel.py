#!/usr/bin/env python3
"""솔토 엑셀 파일 구조 분석 스크립트"""
import os
import json
import sys
from pathlib import Path

try:
    import openpyxl
except ImportError:
    print("openpyxl not installed")
    sys.exit(1)

try:
    import xlrd
except ImportError:
    xlrd = None

def analyze_xlsx(filepath):
    """XLSX 파일의 시트별 컬럼 구조와 샘플 데이터를 분석"""
    result = {"file": str(filepath), "sheets": []}
    try:
        wb = openpyxl.load_workbook(filepath, read_only=True, data_only=True)
        for sheet_name in wb.sheetnames:
            ws = wb[sheet_name]
            sheet_info = {"name": sheet_name, "rows": ws.max_row, "cols": ws.max_column, "headers": [], "sample_data": []}
            # 헤더 추출 (첫 3행까지 확인)
            for row_idx in range(1, min(4, (ws.max_row or 0) + 1)):
                row_data = []
                for col_idx in range(1, min((ws.max_column or 0) + 1, 30)):
                    cell = ws.cell(row=row_idx, column=col_idx)
                    val = cell.value
                    if val is not None:
                        row_data.append(str(val)[:80])
                    else:
                        row_data.append("")
                if row_idx == 1:
                    sheet_info["headers"] = row_data
                else:
                    sheet_info["sample_data"].append(row_data)
            result["sheets"].append(sheet_info)
        wb.close()
    except Exception as e:
        result["error"] = str(e)
    return result

def analyze_xls(filepath):
    """XLS 파일의 시트별 컬럼 구조와 샘플 데이터를 분석"""
    if xlrd is None:
        return {"file": str(filepath), "error": "xlrd not installed"}
    result = {"file": str(filepath), "sheets": []}
    try:
        wb = xlrd.open_workbook(filepath)
        for sheet_name in wb.sheet_names():
            ws = wb.sheet_by_name(sheet_name)
            sheet_info = {"name": sheet_name, "rows": ws.nrows, "cols": ws.ncols, "headers": [], "sample_data": []}
            for row_idx in range(min(3, ws.nrows)):
                row_data = []
                for col_idx in range(min(ws.ncols, 30)):
                    val = ws.cell_value(row_idx, col_idx)
                    if val:
                        row_data.append(str(val)[:80])
                    else:
                        row_data.append("")
                if row_idx == 0:
                    sheet_info["headers"] = row_data
                else:
                    sheet_info["sample_data"].append(row_data)
            result["sheets"].append(sheet_info)
    except Exception as e:
        result["error"] = str(e)
    return result

def scan_directory(base_dir):
    """디렉토리 내 모든 엑셀 파일을 분석"""
    results = {}
    base = Path(base_dir)
    for f in sorted(base.rglob("*")):
        if f.suffix.lower() in ('.xlsx', '.xlsm') and '~$' not in f.name:
            rel = str(f.relative_to(base))
            print(f"  분석 중: {rel}")
            results[rel] = analyze_xlsx(f)
        elif f.suffix.lower() == '.xls' and '~$' not in f.name:
            rel = str(f.relative_to(base))
            print(f"  분석 중: {rel}")
            results[rel] = analyze_xls(f)
    return results

def format_analysis(results, team_name):
    """분석 결과를 마크다운으로 포맷팅"""
    lines = [f"# {team_name} 엑셀 파일 구조 분석\n"]
    for filepath, data in results.items():
        lines.append(f"\n## 📄 {filepath}\n")
        if "error" in data:
            lines.append(f"⚠️ 오류: {data['error']}\n")
            continue
        for sheet in data.get("sheets", []):
            lines.append(f"\n### 시트: `{sheet['name']}` ({sheet['rows']}행 × {sheet['cols']}열)\n")
            headers = [h for h in sheet.get("headers", []) if h.strip()]
            if headers:
                lines.append("**컬럼 헤더:**\n")
                for i, h in enumerate(headers, 1):
                    lines.append(f"  {i}. `{h}`")
                lines.append("")
            samples = sheet.get("sample_data", [])
            if samples:
                non_empty = [[c for c in row if c.strip()] for row in samples]
                non_empty = [r for r in non_empty if r]
                if non_empty:
                    lines.append("**샘플 데이터 (2~3행):**")
                    for row in non_empty[:2]:
                        lines.append(f"  → {' | '.join(row[:8])}")
                    lines.append("")
    return "\n".join(lines)

if __name__ == "__main__":
    base = "documents"
    teams = {
        "MK 개발팀": os.path.join(base, "MK 개발팀"),
        "MK 오더팀": os.path.join(base, "mk 오더"),
        "코치 오더팀": os.path.join(base, "코치 오더"),
        "코치 개발팀": os.path.join(base, "코치 개발팀"),
        "출고팀": os.path.join(base, "출고"),
        "경리팀": os.path.join(base, "경리"),
    }
    
    os.makedirs("analysis", exist_ok=True)
    
    all_analysis = []
    for team_name, team_dir in teams.items():
        if not os.path.exists(team_dir):
            print(f"⚠️ {team_name} 디렉토리 없음: {team_dir}")
            continue
        print(f"\n{'='*60}")
        print(f"📂 {team_name} 분석 시작")
        print(f"{'='*60}")
        results = scan_directory(team_dir)
        md = format_analysis(results, team_name)
        all_analysis.append(md)
        
        # 팀별 분석 파일 저장
        safe_name = team_name.replace(" ", "_")
        with open(f"analysis/{safe_name}_파일분석.md", "w", encoding="utf-8") as f:
            f.write(md)
        print(f"  ✅ analysis/{safe_name}_파일분석.md 저장 완료")
    
    # 전체 통합 분석 파일
    with open("analysis/전체_파일구조_분석.md", "w", encoding="utf-8") as f:
        f.write("# 솔토 전체 엑셀 파일 구조 분석\n\n")
        f.write("이 문서는 각 팀에서 사용하는 엑셀 파일의 시트 구조, 컬럼 헤더, 샘플 데이터를 분석한 결과입니다.\n\n")
        f.write("---\n\n".join(all_analysis))
    
    print(f"\n{'='*60}")
    print("✅ 전체 분석 완료: analysis/전체_파일구조_분석.md")
