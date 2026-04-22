import xlsx from "xlsx";

// Extract text from Excel file
export async function extractExcelText(filePath) {
  try {
    const workbook = xlsx.readFile(filePath);
    let resultText = "";

    workbook.SheetNames.forEach((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const csv = xlsx.utils.sheet_to_csv(sheet);
      resultText += `\n\n--- Sheet: ${sheetName} ---\n`;
      resultText += csv;
    });

    return resultText;
  } catch (error) {
    console.error("❌ Excel Loader Error:", error.message);
    return "";
  }
}