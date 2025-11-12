import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const generatePdfReport = async (elements: (HTMLElement | null)[], fileName: string): Promise<void> => {
    const validElements = elements.filter((el): el is HTMLElement => el !== null);

    if (validElements.length === 0) {
        throw new Error("No content available to generate the report.");
    }
    
    // Using a light theme temporarily for better PDF readability
    document.documentElement.classList.add('light-theme-pdf');

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    for (let i = 0; i < validElements.length; i++) {
        const element = validElements[i];

        // Ensure styles are applied before capturing
        await new Promise(resolve => setTimeout(resolve, 100));

        const canvas = await html2canvas(element, {
            scale: 2, // Higher scale for better quality
            useCORS: true,
            backgroundColor: '#ffffff', // Set a solid background
            onclone: (document) => {
                // In the cloned document, we can force styles for printing
                 document.body.style.background = 'white';
            }
        });
        
        const imgData = canvas.toDataURL('image/png');
        const imgProps = pdf.getImageProperties(imgData);
        
        const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
        let height = imgHeight;
        let position = 0;

        if (i > 0) {
            pdf.addPage();
        }

        // If image is too high, it needs to be split
        if (height > pdfHeight) {
            height = pdfHeight;
        }

        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, height);
    }

    // Revert theme
    document.documentElement.classList.remove('light-theme-pdf');

    pdf.save(fileName);
};