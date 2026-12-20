package app.folio.personallibrary;

import static org.junit.Assert.assertEquals;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.Result;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.oned.EAN13Reader;
import com.google.zxing.oned.EAN13Writer;
import org.junit.Test;

public class BarcodeTest {
    @Test
    public void decodeIsbnFromPrintedBars() throws Exception {
        String isbn = "9780306406157";
        BitMatrix bars = new EAN13Writer().encode(isbn, BarcodeFormat.EAN_13, 480, 200);
        Result result = new EAN13Reader().decodeRow(100, bars.getRow(100, null), null);
        assertEquals(BarcodeFormat.EAN_13, result.getBarcodeFormat());
        assertEquals(isbn, result.getText());
    }
}
