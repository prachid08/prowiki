import fitz  # PyMuPDF
import pytesseract
from PIL import Image
import io

# Test a specific PDF
pdf_path = r"\\SRVFILE01\PROWiki\Sales Invoice SIEA010349.pdf"  # <-- change this

# 1. Check PyMuPDF works
doc = fitz.open(pdf_path)
print(f"✓ PyMuPDF opened PDF: {len(doc)} pages")

# 2. Try native text extraction first
page = doc[0]
native_text = page.get_text("text")
print(f"✓ Native text (first 200 chars): {native_text[:200]}")

# 3. Test page-to-image conversion
pix = page.get_pixmap(matrix=fitz.Matrix(2.0, 2.0))  # 144 DPI
img_data = pix.tobytes("png")
img = Image.open(io.BytesIO(img_data))
print(f"✓ PyMuPDF rendered page to image: {img.size}")

# 4. Test Tesseract OCR
print(f"Tesseract path: {pytesseract.pytesseract.tesseract_cmd}")
ocr_text = pytesseract.image_to_string(img, lang='eng')
print(f"✓ Tesseract OCR result (first 200 chars): {ocr_text[:200]}")

doc.close()
print("\n✅ ALL TESTS PASSED")
