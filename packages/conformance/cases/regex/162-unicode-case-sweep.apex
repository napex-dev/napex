// What (?iu) matches of each character the org gives a case: the whole Basic Multilingual Plane, and only the differences from {c, c.toUpperCase(), c.toLowerCase()}.
public String hex(Integer code) {
    String digits = '0123456789ABCDEF';
    return digits.substring(Math.mod(code / 4096, 16), Math.mod(code / 4096, 16) + 1) + digits.substring(Math.mod(code / 256, 16), Math.mod(code / 256, 16) + 1) + digits.substring(Math.mod(code / 16, 16), Math.mod(code / 16, 16) + 1) + digits.substring(Math.mod(code, 16), Math.mod(code, 16) + 1);
}
Set<Integer> newer = new Set<Integer>{ 42958, 42959, 42962, 42963, 42964, 42965 };
List<Integer> cased = new List<Integer>();
for (Integer code = 0; code < 65536; code++) {
    if (code >= 55296 && code < 57344) continue;
    if (newer.contains(code)) continue;
    String c = String.fromCharArray(new List<Integer>{ code });
    if (!c.toUpperCase().equals(c) || !c.toLowerCase().equals(c)) cased.add(code);
}
System.debug('cased ' + cased.size());
String haystack = String.fromCharArray(cased);
for (Integer k = cased.size() * 0 / 4; k < cased.size() * 1 / 4; k++) {
    String c = String.fromCharArray(new List<Integer>{ cased[k] });
    Set<Integer> expected = new Set<Integer>{ cased[k] };
    for (String other : new List<String>{ c.toUpperCase(), c.toLowerCase() }) if (other.length() == 1) expected.add(other.getChars()[0]);
    Set<Integer> found = new Set<Integer>();
    Matcher m = Pattern.compile('(?iu)' + c).matcher(haystack);
    while (m.find()) found.add(m.group().getChars()[0]);
    if (!found.equals(expected)) {
        List<String> told = new List<String>();
        for (Integer code : found) told.add(hex(code));
        told.sort();
        System.debug(hex(cased[k]) + ' ' + String.join(told, ','));
    }
}
// next transaction
public String hex(Integer code) {
    String digits = '0123456789ABCDEF';
    return digits.substring(Math.mod(code / 4096, 16), Math.mod(code / 4096, 16) + 1) + digits.substring(Math.mod(code / 256, 16), Math.mod(code / 256, 16) + 1) + digits.substring(Math.mod(code / 16, 16), Math.mod(code / 16, 16) + 1) + digits.substring(Math.mod(code, 16), Math.mod(code, 16) + 1);
}
Set<Integer> newer = new Set<Integer>{ 42958, 42959, 42962, 42963, 42964, 42965 };
List<Integer> cased = new List<Integer>();
for (Integer code = 0; code < 65536; code++) {
    if (code >= 55296 && code < 57344) continue;
    if (newer.contains(code)) continue;
    String c = String.fromCharArray(new List<Integer>{ code });
    if (!c.toUpperCase().equals(c) || !c.toLowerCase().equals(c)) cased.add(code);
}
System.debug('cased ' + cased.size());
String haystack = String.fromCharArray(cased);
for (Integer k = cased.size() * 1 / 4; k < cased.size() * 2 / 4; k++) {
    String c = String.fromCharArray(new List<Integer>{ cased[k] });
    Set<Integer> expected = new Set<Integer>{ cased[k] };
    for (String other : new List<String>{ c.toUpperCase(), c.toLowerCase() }) if (other.length() == 1) expected.add(other.getChars()[0]);
    Set<Integer> found = new Set<Integer>();
    Matcher m = Pattern.compile('(?iu)' + c).matcher(haystack);
    while (m.find()) found.add(m.group().getChars()[0]);
    if (!found.equals(expected)) {
        List<String> told = new List<String>();
        for (Integer code : found) told.add(hex(code));
        told.sort();
        System.debug(hex(cased[k]) + ' ' + String.join(told, ','));
    }
}
// next transaction
public String hex(Integer code) {
    String digits = '0123456789ABCDEF';
    return digits.substring(Math.mod(code / 4096, 16), Math.mod(code / 4096, 16) + 1) + digits.substring(Math.mod(code / 256, 16), Math.mod(code / 256, 16) + 1) + digits.substring(Math.mod(code / 16, 16), Math.mod(code / 16, 16) + 1) + digits.substring(Math.mod(code, 16), Math.mod(code, 16) + 1);
}
Set<Integer> newer = new Set<Integer>{ 42958, 42959, 42962, 42963, 42964, 42965 };
List<Integer> cased = new List<Integer>();
for (Integer code = 0; code < 65536; code++) {
    if (code >= 55296 && code < 57344) continue;
    if (newer.contains(code)) continue;
    String c = String.fromCharArray(new List<Integer>{ code });
    if (!c.toUpperCase().equals(c) || !c.toLowerCase().equals(c)) cased.add(code);
}
System.debug('cased ' + cased.size());
String haystack = String.fromCharArray(cased);
for (Integer k = cased.size() * 2 / 4; k < cased.size() * 3 / 4; k++) {
    String c = String.fromCharArray(new List<Integer>{ cased[k] });
    Set<Integer> expected = new Set<Integer>{ cased[k] };
    for (String other : new List<String>{ c.toUpperCase(), c.toLowerCase() }) if (other.length() == 1) expected.add(other.getChars()[0]);
    Set<Integer> found = new Set<Integer>();
    Matcher m = Pattern.compile('(?iu)' + c).matcher(haystack);
    while (m.find()) found.add(m.group().getChars()[0]);
    if (!found.equals(expected)) {
        List<String> told = new List<String>();
        for (Integer code : found) told.add(hex(code));
        told.sort();
        System.debug(hex(cased[k]) + ' ' + String.join(told, ','));
    }
}
// next transaction
public String hex(Integer code) {
    String digits = '0123456789ABCDEF';
    return digits.substring(Math.mod(code / 4096, 16), Math.mod(code / 4096, 16) + 1) + digits.substring(Math.mod(code / 256, 16), Math.mod(code / 256, 16) + 1) + digits.substring(Math.mod(code / 16, 16), Math.mod(code / 16, 16) + 1) + digits.substring(Math.mod(code, 16), Math.mod(code, 16) + 1);
}
Set<Integer> newer = new Set<Integer>{ 42958, 42959, 42962, 42963, 42964, 42965 };
List<Integer> cased = new List<Integer>();
for (Integer code = 0; code < 65536; code++) {
    if (code >= 55296 && code < 57344) continue;
    if (newer.contains(code)) continue;
    String c = String.fromCharArray(new List<Integer>{ code });
    if (!c.toUpperCase().equals(c) || !c.toLowerCase().equals(c)) cased.add(code);
}
System.debug('cased ' + cased.size());
String haystack = String.fromCharArray(cased);
for (Integer k = cased.size() * 3 / 4; k < cased.size() * 4 / 4; k++) {
    String c = String.fromCharArray(new List<Integer>{ cased[k] });
    Set<Integer> expected = new Set<Integer>{ cased[k] };
    for (String other : new List<String>{ c.toUpperCase(), c.toLowerCase() }) if (other.length() == 1) expected.add(other.getChars()[0]);
    Set<Integer> found = new Set<Integer>();
    Matcher m = Pattern.compile('(?iu)' + c).matcher(haystack);
    while (m.find()) found.add(m.group().getChars()[0]);
    if (!found.equals(expected)) {
        List<String> told = new List<String>();
        for (Integer code : found) told.add(hex(code));
        told.sort();
        System.debug(hex(cased[k]) + ' ' + String.join(told, ','));
    }
}
// next transaction
public String hex(Integer code) {
    String digits = '0123456789ABCDEF';
    return digits.substring(Math.mod(code / 4096, 16), Math.mod(code / 4096, 16) + 1) + digits.substring(Math.mod(code / 256, 16), Math.mod(code / 256, 16) + 1) + digits.substring(Math.mod(code / 16, 16), Math.mod(code / 16, 16) + 1) + digits.substring(Math.mod(code, 16), Math.mod(code, 16) + 1);
}
Set<Integer> newer = new Set<Integer>{ 42958, 42959, 42962, 42963, 42964, 42965 };
List<Integer> cased = new List<Integer>();
for (Integer code = 0; code < 65536; code++) {
    if (code >= 55296 && code < 57344) continue;
    if (newer.contains(code)) continue;
    String c = String.fromCharArray(new List<Integer>{ code });
    if (!c.toUpperCase().equals(c) || !c.toLowerCase().equals(c)) cased.add(code);
}
System.debug('cased ' + cased.size());
Set<Integer> known = new Set<Integer>(cased);
List<Integer> uncased = new List<Integer>();
for (Integer code = 0; code < 65536; code++) {
    if ((code < 55296 || code >= 57344) && !known.contains(code)) uncased.add(code);
}
System.debug('uncased ' + uncased.size());
Matcher m = Pattern.compile('(?iu)[' + String.fromCharArray(cased) + ']').matcher(String.fromCharArray(uncased));
while (m.find()) System.debug('folded ' + hex(m.group().getChars()[0]));
for (List<Integer> pair : new List<List<Integer>>{ new List<Integer>{ 42958, 42959 }, new List<Integer>{ 42962, 42963 }, new List<Integer>{ 42964, 42965 } }) {
    String a = String.fromCharArray(new List<Integer>{ pair[0] });
    String b = String.fromCharArray(new List<Integer>{ pair[1] });
    System.debug('newer than the org ' + hex(pair[0]) + ' ' + Pattern.matches('(?iu)' + a, b) + ' ' + Pattern.matches('(?iu)' + b, a) + ' ' + Pattern.matches('(?iu)' + a, a));
}
