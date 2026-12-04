<?php
declare(strict_types=1);

/**
 * Pure-PHP A4 Invoice PDF 1.4 Generator for Sobha's Home Food.
 * Embeds Kitchen_logo.jpeg natively (/DCTDecode) and renders crisp vector ₹ glyphs.
 */

function pdf_clean_str(string $text): string
{
    $normalized = str_replace(
        ['—', '–', '‘', '’', '“', '”', '•', '·', '×'],
        ['-', '-', "'", "'", '"', '"', '*', '-', 'x'],
        $text
    );
    $win1252 = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $normalized);
    if ($win1252 === false) {
        $win1252 = preg_replace('/[^\x20-\x7E]/', '', $normalized) ?? '';
    }
    return str_replace(["\r\n", "\r", "\n"], ' ', $win1252);
}

function pdf_escape(string $text): string
{
    $s = pdf_clean_str($text);
    return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $s);
}

function pdf_approx_width(string $text, float $fontSize, bool $bold = false): float
{
    $s = pdf_clean_str($text);
    $len = strlen($s);
    $sum = 0.0;
    for ($i = 0; $i < $len; $i++) {
        $ch = $s[$i];
        if (strpos('ilIjtf.,:;\'|! ', $ch) !== false) {
            $w = 0.28;
        } elseif (strpos('mwMW@%', $ch) !== false) {
            $w = 0.84;
        } elseif ($ch >= 'A' && $ch <= 'Z') {
            $w = 0.67;
        } elseif ($ch >= '0' && $ch <= '9') {
            $w = 0.56;
        } else {
            $w = 0.50;
        }
        $sum += $w * ($bold ? 1.05 : 1.0);
    }
    return $sum * $fontSize;
}

function pdf_wrap_lines(string $text, float $maxWidthPt, float $fontSize, bool $bold = false): array
{
    $clean = trim(pdf_clean_str($text));
    if ($clean === '') {
        return [''];
    }
    $words = preg_split('/\s+/', $clean) ?: [$clean];
    $lines = [];
    $current = '';
    foreach ($words as $word) {
        $candidate = $current === '' ? $word : ($current . ' ' . $word);
        if (pdf_approx_width($candidate, $fontSize, $bold) <= $maxWidthPt) {
            $current = $candidate;
        } else {
            if ($current !== '') {
                $lines[] = $current;
                $current = $word;
            } else {
                // Hard split single unbroken token
                $chunk = '';
                $chars = str_split($word);
                foreach ($chars as $c) {
                    if (pdf_approx_width($chunk . $c, $fontSize, $bold) > $maxWidthPt && $chunk !== '') {
                        $lines[] = $chunk;
                        $chunk = $c;
                    } else {
                        $chunk .= $c;
                    }
                }
                $current = $chunk;
            }
        }
    }
    if ($current !== '') {
        $lines[] = $current;
    }
    return $lines ?: [''];
}

function pdf_draw_text(float $x, float $y, string $text, string $fontKey = 'F1', float $size = 10.0, string $rgb = '0.208 0.145 0.122'): string
{
    return sprintf(
        "BT /%s %.2f Tf %s rg 1 0 0 1 %.2f %.2f Tm (%s) Tj ET\n",
        $fontKey,
        $size,
        $rgb,
        $x,
        $y,
        pdf_escape($text)
    );
}

function pdf_draw_text_right(float $rightX, float $y, string $text, string $fontKey = 'F1', float $size = 10.0, string $rgb = '0.208 0.145 0.122'): string
{
    $bold = in_array($fontKey, ['F2', 'F3'], true);
    $w = pdf_approx_width($text, $size, $bold);
    return pdf_draw_text(max(40.0, $rightX - $w), $y, $text, $fontKey, $size, $rgb);
}

/**
 * Draws a crisp vector ₹ glyph followed by a right-aligned formatted number.
 */
function pdf_draw_rupee_right(float $rightX, float $y, float $amount, string $fontKey = 'F1', float $size = 10.0, string $rgb = '0.208 0.145 0.122', string $prefix = ''): string
{
    $bold = in_array($fontKey, ['F2', 'F3'], true);
    $numStr = number_format(abs($amount), 2);
    $numW = pdf_approx_width($numStr, $size, $bold);
    $rupeeAdvance = $size * 0.62;
    $scale = $size / 10.0;
    $numX = $rightX - $numW;
    $rupeeX = $numX - $rupeeAdvance;

    $out = pdf_draw_text($numX, $y, $numStr, $fontKey, $size, $rgb);
    $symName = $bold ? 'RupeeBold' : 'RupeeReg';
    $out .= sprintf("q %s RG %s rg %.4f 0 0 %.4f %.2f %.2f cm /%s Do Q\n", $rgb, $rgb, $scale, $scale, $rupeeX, $y - ($size * 0.05), $symName);
    if ($prefix !== '') {
        $prefW = pdf_approx_width($prefix, $size, $bold);
        $out .= pdf_draw_text($rupeeX - $prefW - 1.5, $y, $prefix, $fontKey, $size, $rgb);
    }
    return $out;
}

function build_invoice_pdf(array $order, array $inv): string
{
    $pageW = 595.28; // A4 width pt
    $pageH = 841.89; // A4 height pt
    $margin = 40.0;
    $contentW = $pageW - 2 * $margin; // 515.28pt
    $rightEdge = $pageW - $margin;    // 555.28pt

    $burgundy = '0.392 0.118 0.086';      // #641E16
    $darkBrown = '0.208 0.145 0.122';     // #35251F
    $mutedInk = '0.369 0.278 0.243';      // #5E473E
    $softGold = '0.776 0.612 0.271';      // #C69C45
    $creamFill = '0.996 0.976 0.945';     // #FFF9F1
    $tableHeadFill = '0.392 0.118 0.086'; // #641E16
    $altRowFill = '0.992 0.980 0.961';    // #FDFAF5
    $borderWarm = '0.906 0.847 0.765';    // #E7D8C3
    $sageInk = '0.180 0.420 0.278';       // #2E6B47
    $white = '1 1 1';

    $logoPath = __DIR__ . '/../../frontend/assets/Kitchen_logo.jpeg';
    $hasLogo = is_file($logoPath);
    $logoBytes = '';
    $logoW = 0;
    $logoH = 0;
    if ($hasLogo) {
        $info = @getimagesize($logoPath);
        if ($info && ($info[2] ?? 0) === IMAGETYPE_JPEG) {
            $logoW = (int) $info[0];
            $logoH = (int) $info[1];
            $logoBytes = (string) file_get_contents($logoPath);
        } else {
            $hasLogo = false;
        }
    }

    $pages = [];
    $s = '';

    $beginPage = static function (bool $isFirst = false) use (&$s, $pageW, $pageH, $burgundy, $softGold, $margin, $rightEdge): void {
        $s = '';
        // Crisp white A4 page background
        $s .= sprintf("1 1 1 rg 0 0 %.2f %.2f re f\n", $pageW, $pageH);
        // Top burgundy brand band + subtle gold hairline
        $s .= sprintf("%s rg 0 %.2f %.2f 8 re f\n", $burgundy, $pageH - 8.0, $pageW);
        $s .= sprintf("%s rg 0 %.2f %.2f 2 re f\n", $softGold, $pageH - 10.0, $pageW);
        if (!$isFirst) {
            $s .= pdf_draw_text($margin, $pageH - 36.0, "Sobha's Home Food — Invoice Continuation", 'F2', 10.0, $burgundy);
            $s .= sprintf("%s RG 0.8 w %.2f %.2f m %.2f %.2f l S\n", $burgundy, $margin, $pageH - 44.0, $rightEdge, $pageH - 44.0);
        }
    };

    $endPage = static function () use (&$pages, &$s, $margin, $rightEdge, $pageW, $borderWarm, $burgundy, $mutedInk): void {
        // Consistent A4 footer on every page
        $s .= sprintf("%s RG 0.8 w %.2f 66 m %.2f 66 l S\n", $borderWarm, $margin, $rightEdge);
        $thank = "Thank you for ordering from Sobha's Home Food!";
        $thankW = pdf_approx_width($thank, 10.5, true);
        $s .= pdf_draw_text(($pageW - $thankW) / 2.0, 48.0, $thank, 'F2', 10.5, $burgundy);
        $sub = "Homemade with Love, Served with Tradition. | Computer-generated invoice.";
        $subW = pdf_approx_width($sub, 8.2, false);
        $s .= pdf_draw_text(($pageW - $subW) / 2.0, 34.0, $sub, 'F1', 8.2, $mutedInk);
        $pages[] = $s;
    };

    $beginPage(true);

    // Header Section: Kitchen Logo + Business Info + Invoice Meta
    $headerTopY = $pageH - 30.0; // ~811.89
    if ($hasLogo) {
        $logoBox = 62.0;
        $logoY = $headerTopY - $logoBox;
        $s .= sprintf("q %.2f 0 0 %.2f %.2f %.2f cm /LogoImg Do Q\n", $logoBox, $logoBox, $margin, $logoY);
    }

    $bizX = $hasLogo ? ($margin + 74.0) : $margin;
    $s .= pdf_draw_text($bizX, $headerTopY - 16.0, "Sobha's Home Food", 'F3', 20.0, $burgundy);
    $s .= pdf_draw_text($bizX, $headerTopY - 30.0, 'Homemade with Love, Served with Tradition.', 'F4', 9.0, $mutedInk);

    $bizTextY = $headerTopY - 43.0;
    $kitchenAddr = trim((string) ($inv['kitchen_address'] ?? ''));
    if ($kitchenAddr !== '') {
        foreach (array_slice(pdf_wrap_lines($kitchenAddr, 215.0, 8.5, false), 0, 2) as $line) {
            $s .= pdf_draw_text($bizX, $bizTextY, $line, 'F1', 8.5, $mutedInk);
            $bizTextY -= 11.0;
        }
    }
    $kitchenPhone = trim((string) ($inv['kitchen_contact'] ?? ''));
    if ($kitchenPhone !== '') {
        $s .= pdf_draw_text($bizX, $bizTextY, 'Phone: ' . $kitchenPhone, 'F1', 8.5, $mutedInk);
        $bizTextY -= 11.0;
    }
    $gst = trim((string) ($inv['kitchen_gst'] ?? ''));
    if ($gst !== '' && strtoupper($gst) !== 'N/A') {
        $s .= pdf_draw_text($bizX, $bizTextY, 'GSTIN: ' . $gst, 'F1', 8.5, $mutedInk);
        $bizTextY -= 11.0;
    }

    // Right side Invoice Header
    $issuedDisplay = !empty($inv['issued_at'])
        ? date('d M Y, h:i A', strtotime((string) $inv['issued_at']))
        : date('d M Y, h:i A');
    $orderDateDisplay = trim(($order['order_date'] ?? '') . ' ' . ($order['order_time'] ?? ''));

    $s .= pdf_draw_text_right($rightEdge, $headerTopY - 15.0, 'INVOICE', 'F2', 17.0, $burgundy);
    $s .= pdf_draw_text_right($rightEdge, $headerTopY - 31.0, 'Invoice No.: ' . $inv['invoice_number'], 'F2', 9.2, $darkBrown);
    $s .= pdf_draw_text_right($rightEdge, $headerTopY - 43.0, 'Order ID: #' . $order['order_number'], 'F1', 9.0, $mutedInk);
    $s .= pdf_draw_text_right($rightEdge, $headerTopY - 55.0, 'Invoice Date: ' . $issuedDisplay, 'F1', 8.5, $mutedInk);
    if ($orderDateDisplay !== '') {
        $s .= pdf_draw_text_right($rightEdge, $headerTopY - 67.0, 'Order Date: ' . $orderDateDisplay, 'F1', 8.5, $mutedInk);
    }

    $dividerY = min($bizTextY - 6.0, $headerTopY - 76.0);
    $s .= sprintf("%s RG 1.4 w %.2f %.2f m %.2f %.2f l S\n", $burgundy, $margin, $dividerY, $rightEdge, $dividerY);

    // Customer & Payment Details Boxes
    $boxTopY = $dividerY - 14.0;
    $leftBoxW = 285.0;
    $rightBoxX = $margin + $leftBoxW + 14.0;
    $rightBoxW = $rightEdge - $rightBoxX;

    $addrLines = [];
    $deliveryAddr = trim((string) ($inv['delivery_address'] ?? ''));
    if ($deliveryAddr !== '') {
        $addrLines = pdf_wrap_lines($deliveryAddr, $leftBoxW - 24.0, 8.8, false);
    }
    $boxHeight = max(72.0, 48.0 + count($addrLines) * 11.5);
    $boxBottomY = $boxTopY - $boxHeight;

    $s .= sprintf("%s rg %s RG 0.8 w %.2f %.2f %.2f %.2f re B\n", $creamFill, $borderWarm, $margin, $boxBottomY, $leftBoxW, $boxHeight);
    $s .= sprintf("%s rg %s RG 0.8 w %.2f %.2f %.2f %.2f re B\n", $creamFill, $borderWarm, $rightBoxX, $boxBottomY, $rightBoxW, $boxHeight);

    // Left box content: Customer
    $cy = $boxTopY - 15.0;
    $s .= pdf_draw_text($margin + 12.0, $cy, 'CUSTOMER DETAILS', 'F2', 8.2, $burgundy);
    $cy -= 14.0;
    $s .= pdf_draw_text($margin + 12.0, $cy, (string) $inv['customer_name'], 'F2', 10.2, $darkBrown);
    $cy -= 13.0;
    if (!empty($inv['customer_phone'])) {
        $s .= pdf_draw_text($margin + 12.0, $cy, 'Phone: ' . $inv['customer_phone'], 'F1', 8.8, $mutedInk);
        $cy -= 12.0;
    }
    foreach ($addrLines as $al) {
        $s .= pdf_draw_text($margin + 12.0, $cy, $al, 'F1', 8.6, $mutedInk);
        $cy -= 11.5;
    }

    // Right box content: Payment & Order Status
    $py = $boxTopY - 15.0;
    $s .= pdf_draw_text($rightBoxX + 12.0, $py, 'PAYMENT & STATUS', 'F2', 8.2, $burgundy);
    $py -= 15.0;
    $pmLabel = strtoupper((string) ($order['payment_method'] ?? 'COD'));
    $psLabel = strtoupper((string) ($inv['payment_status'] ?? 'PENDING'));
    $osLabel = (string) ($order['status_label'] ?? $order['status'] ?? '');
    $s .= pdf_draw_text($rightBoxX + 12.0, $py, 'Payment Method: ' . $pmLabel, 'F1', 9.0, $darkBrown);
    $py -= 13.0;
    $s .= pdf_draw_text($rightBoxX + 12.0, $py, 'Payment Status: ' . $psLabel, 'F2', 9.0, $psLabel === 'PAID' ? $sageInk : $burgundy);
    $py -= 13.0;
    $s .= pdf_draw_text($rightBoxX + 12.0, $py, 'Order Status: ' . $osLabel, 'F1', 8.8, $mutedInk);

    // Table Layout (4 clean columns: Item | Quantity | Unit Price | Total)
    $colItemX = $margin + 10.0;
    $colQtyX = $margin + 315.0;
    $colUnitRight = $margin + 418.0;
    $colTotalRight = $rightEdge - 10.0;

    $drawTableHeader = static function (float $topY) use (&$s, $margin, $contentW, $tableHeadFill, $white, $colItemX, $colQtyX, $colUnitRight, $colTotalRight): float {
        $h = 24.0;
        $yBottom = $topY - $h;
        $s .= sprintf("%s rg %.2f %.2f %.2f %.2f re f\n", $tableHeadFill, $margin, $yBottom, $contentW, $h);
        $ty = $yBottom + 8.0;
        $s .= pdf_draw_text($colItemX, $ty, 'Item', 'F2', 9.2, $white);
        $s .= pdf_draw_text_right($colQtyX + 12.0, $ty, 'Quantity', 'F2', 9.2, $white);
        $s .= pdf_draw_text_right($colUnitRight, $ty, 'Unit Price', 'F2', 9.2, $white);
        $s .= pdf_draw_text_right($colTotalRight, $ty, 'Total', 'F2', 9.2, $white);
        return $yBottom;
    };

    $cursorY = $drawTableHeader($boxBottomY - 18.0);
    $items = $order['items'] ?? [];
    foreach ($items as $idx => $item) {
        $nameLines = pdf_wrap_lines((string) $item['item_name'], 255.0, 9.5, false);
        $rowH = max(24.0, 10.0 + count($nameLines) * 13.0);

        if ($cursorY - $rowH < 170.0) {
            $endPage();
            $beginPage(false);
            $cursorY = $drawTableHeader($pageH - 60.0);
        }

        $rowBottom = $cursorY - $rowH;
        if ($idx % 2 === 1) {
            $s .= sprintf("%s rg %.2f %.2f %.2f %.2f re f\n", $altRowFill, $margin, $rowBottom, $contentW, $rowH);
        }
        $s .= sprintf("%s RG 0.5 w %.2f %.2f m %.2f %.2f l S\n", $borderWarm, $margin, $rowBottom, $rightEdge, $rowBottom);

        $lineY = $cursorY - 15.0;
        foreach ($nameLines as $nl) {
            $s .= pdf_draw_text($colItemX, $lineY, $nl, 'F1', 9.5, $darkBrown);
            $lineY -= 12.5;
        }
        $midY = $cursorY - 15.0;
        $s .= pdf_draw_text_right($colQtyX + 12.0, $midY, (string) ((int) $item['quantity']), 'F1', 9.5, $darkBrown);
        $s .= pdf_draw_rupee_right($colUnitRight, $midY, (float) $item['unit_price'], 'F1', 9.5, $darkBrown);
        $s .= pdf_draw_rupee_right($colTotalRight, $midY, (float) $item['subtotal'], 'F2', 9.5, $darkBrown);

        $cursorY = $rowBottom;
    }

    // Build only applicable Summary Lines (Subtotal + optional Delivery, Discount, Tax + Final Total)
    $summaryLines = [
        ['label' => 'Subtotal', 'amount' => (float) $inv['subtotal'], 'prefix' => '', 'color' => $darkBrown],
    ];
    if ((float) ($inv['delivery_fee'] ?? 0) > 0) {
        $summaryLines[] = ['label' => 'Delivery Charges', 'amount' => (float) $inv['delivery_fee'], 'prefix' => '', 'color' => $darkBrown];
    }
    if ((float) ($inv['discount_amount'] ?? 0) > 0) {
        $summaryLines[] = ['label' => 'Discount', 'amount' => (float) $inv['discount_amount'], 'prefix' => '-', 'color' => $sageInk];
    }
    if ((float) ($inv['tax_amount'] ?? 0) > 0) {
        $taxRate = (float) ($inv['tax_rate'] ?? 0);
        $taxLbl = $taxRate > 0 ? sprintf('Tax / GST (%.2f%%)', $taxRate) : 'Tax / GST';
        $summaryLines[] = ['label' => $taxLbl, 'amount' => (float) $inv['tax_amount'], 'prefix' => '', 'color' => $darkBrown];
    }

    $totalsBoxH = count($summaryLines) * 18.0 + 44.0;
    if ($cursorY - $totalsBoxH < 84.0) {
        $endPage();
        $beginPage(false);
        $cursorY = $pageH - 64.0;
    }

    $totLeftX = 325.0;
    $totY = $cursorY - 22.0;

    foreach ($summaryLines as $sl) {
        $s .= pdf_draw_text($totLeftX, $totY, $sl['label'], 'F1', 9.5, $mutedInk);
        $s .= pdf_draw_rupee_right($rightEdge - 8.0, $totY, $sl['amount'], 'F1', 9.5, $sl['color'], $sl['prefix']);
        $totY -= 18.0;
    }

    $s .= sprintf("%s RG 1.2 w %.2f %.2f m %.2f %.2f l S\n", $burgundy, $totLeftX, $totY + 6.0, $rightEdge, $totY + 6.0);
    $totY -= 14.0;
    $s .= sprintf("%s rg %.2f %.2f %.2f 26 re f\n", $creamFill, $totLeftX - 8.0, $totY - 7.0, ($rightEdge - $totLeftX) + 8.0);
    $s .= pdf_draw_text($totLeftX, $totY + 2.0, 'Final Payable Amount', 'F2', 11.0, $burgundy);
    $s .= pdf_draw_rupee_right($rightEdge - 8.0, $totY + 2.0, (float) $inv['grand_total'], 'F2', 11.5, $burgundy);

    $endPage();

    // Assemble PDF 1.4 objects cleanly
    $objects = [];
    $addObj = static function (string $body) use (&$objects): int {
        $id = count($objects) + 1;
        $objects[$id] = $body;
        return $id;
    };

    $font1Id = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    $font2Id = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    $font3Id = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');
    $font4Id = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');

    // Crisp Vector ₹ Form XObjects (Regular and Bold, 7.5x10pt coordinate box)
    $rupeePaths = "1 J 1 j 0.8 8.3 m 6.4 8.3 l S 0.8 6.3 m 6.2 6.3 l S 2.4 8.3 m 4.7 8.3 5.5 7.4 5.5 6.3 c 5.5 5.0 4.4 4.3 2.1 4.3 c S 1.4 4.3 m 2.6 4.3 l 5.3 0.7 l S";
    $rupeeRegStream = "0.85 w " . $rupeePaths . "\n";
    $rupeeBoldStream = "1.20 w " . $rupeePaths . "\n";

    $rupeeRegId = $addObj(sprintf("<< /Type /XObject /Subtype /Form /BBox [0 0 7.5 10] /Length %d >>\nstream\n%sendstream", strlen($rupeeRegStream), $rupeeRegStream));
    $rupeeBoldId = $addObj(sprintf("<< /Type /XObject /Subtype /Form /BBox [0 0 7.5 10] /Length %d >>\nstream\n%sendstream", strlen($rupeeBoldStream), $rupeeBoldStream));

    $logoId = null;
    if ($hasLogo && $logoBytes !== '') {
        $logoId = $addObj(sprintf(
            "<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length %d >>\nstream\n%s\nendstream",
            $logoW,
            $logoH,
            strlen($logoBytes),
            $logoBytes
        ));
    }

    $xobjRefs = sprintf('/RupeeReg %d 0 R /RupeeBold %d 0 R', $rupeeRegId, $rupeeBoldId);
    if ($logoId !== null) {
        $xobjRefs .= sprintf(' /LogoImg %d 0 R', $logoId);
    }

    $pagesPlaceholderId = $addObj(''); // Replaced after page IDs are allocated
    $catalogId = $addObj(sprintf('<< /Type /Catalog /Pages %d 0 R >>', $pagesPlaceholderId));

    $pageIds = [];
    foreach ($pages as $pageStream) {
        $compressed = gzcompress($pageStream, 6);
        $contentId = $addObj(sprintf(
            "<< /Filter /FlateDecode /Length %d >>\nstream\n%s\nendstream",
            strlen($compressed),
            $compressed
        ));
        $pageId = $addObj(sprintf(
            '<< /Type /Page /Parent %d 0 R /MediaBox [0 0 %.2f %.2f] /Resources << /Font << /F1 %d 0 R /F2 %d 0 R /F3 %d 0 R /F4 %d 0 R >> /XObject << %s >> >> /Contents %d 0 R >>',
            $pagesPlaceholderId,
            $pageW,
            $pageH,
            $font1Id,
            $font2Id,
            $font3Id,
            $font4Id,
            $xobjRefs,
            $contentId
        ));
        $pageIds[] = $pageId;
    }

    $kidsStr = implode(' ', array_map(static fn($pid): string => $pid . ' 0 R', $pageIds));
    $objects[$pagesPlaceholderId] = sprintf('<< /Type /Pages /Kids [%s] /Count %d >>', $kidsStr, count($pageIds));

    // Serialize PDF with exact xref offsets
    $pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
    $offsets = [];
    foreach ($objects as $id => $body) {
        $offsets[$id] = strlen($pdf);
        $pdf .= "{$id} 0 obj\n{$body}\nendobj\n";
    }

    $xrefOffset = strlen($pdf);
    $totalCount = count($objects) + 1;
    $pdf .= "xref\n0 {$totalCount}\n0000000000 65535 f \n";
    for ($i = 1; $i <= count($objects); $i++) {
        $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
    }
    $pdf .= "trailer\n<< /Size {$totalCount} /Root {$catalogId} 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF";

    return $pdf;
}
