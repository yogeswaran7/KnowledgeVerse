"""Generate original numbered pages for segmentation tests (no textbook content)."""

from io import BytesIO
from pathlib import Path
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject


def fixture(count, blank=()):
    pdf = PdfWriter()
    font = DictionaryObject(
        {
            NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
        }
    )
    for number in range(1, count + 1):
        page = pdf.add_blank_page(width=420, height=320)
        if number in blank:
            continue
        page[NameObject("/Resources")] = DictionaryObject(
            {
                NameObject("/Font"): DictionaryObject(
                    {NameObject("/F1"): pdf._add_object(font)}
                )
            }
        )
        stream = DecodedStreamObject()
        stream.set_data(
            f"BT /F1 16 Tf 30 240 Td (Fixture page {number}) Tj 0 -28 Td (This numbered page tests book segmentation.) Tj ET".encode()
        )
        page[NameObject("/Contents")] = pdf._add_object(stream)
    out = BytesIO()
    pdf.write(out)
    return out.getvalue()


if __name__ == "__main__":
    Path(__file__).with_name("21-pages.pdf").write_bytes(fixture(21, blank=(5,)))
