// The character class methods of String over letters, digits and spaces beyond ASCII.
for (String s : new List<String>{ 'æ', 'é', 'Ø', 'Å', 'ß', 'Δ', 'ж', '中', 'ǅ', '١', '²', '½', 'é', '\u00a0', '\u2003', '\u200b', 'abæ1', 'ÆØ', 'æ ø' }) {
    System.debug(s + ' alpha=' + s.isAlpha() + ' alnum=' + s.isAlphanumeric() + ' num=' + s.isNumeric() + ' lower=' + s.isAllLowerCase() + ' upper=' + s.isAllUpperCase()
        + ' white=' + s.isWhitespace() + ' blank=' + String.isBlank(s) + ' deleted=' + s.deleteWhitespace().length() + ' normal=' + s.normalizeSpace().length());
}
