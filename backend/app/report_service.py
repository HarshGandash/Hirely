from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, ListFlowable, ListItem
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from xml.sax.saxutils import escape

def create_report(filename: str, result: dict) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=48, leftMargin=48, topMargin=48, bottomMargin=48)
    styles = getSampleStyleSheet()
    title = ParagraphStyle("TitleBlue", parent=styles["Title"], textColor=colors.HexColor("#5145cd"), alignment=0)
    story = [Paragraph("ResumeIQ Analysis Report", title), Spacer(1, 12)]
    story.append(Paragraph(f"<b>File:</b> {escape(filename)}", styles["BodyText"]))
    story.append(Paragraph(f"<b>Candidate:</b> {escape(result.get('candidate_name','Not identified'))}", styles["BodyText"]))
    story.append(Paragraph(f"<b>Job match indicator:</b> {result.get('job_match_score',0)}%", styles["BodyText"]))
    story.append(Paragraph(f"<b>Keyword coverage:</b> {result.get('keyword_coverage',0)}%", styles["BodyText"]))
    story.append(Spacer(1, 12))
    sections = [("Professional summary", [result.get("professional_summary","")]), ("Detected skills", result.get("detected_skills",[])), ("Strengths", result.get("strengths",[])), ("Areas to improve", result.get("improvements",[])), ("Matched skills", result.get("matched_skills",[])), ("Missing skills", result.get("missing_skills",[])), ("Recommendations", [f"{x['area']}: {x['recommendation']}" for x in result.get("suggestions",[])]), ("Formatting feedback", result.get("formatting_feedback",[]))]
    for heading, items in sections:
        story.append(Paragraph(escape(heading), styles["Heading2"]))
        for item in items:
            story.append(Paragraph("• " + escape(str(item)), styles["BodyText"]))
            story.append(Spacer(1, 4))
    story.append(Spacer(1, 10))
    story.append(Paragraph(escape(result.get("disclaimer", "This is an AI-generated review, not a hiring decision.")), styles["Italic"]))
    doc.build(story)
    return buffer.getvalue()
