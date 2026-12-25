@IsTest
private class Tst_Q90Suffix {
    static String shown(String text) {
        try {
            Id value = Id.valueOf(text);
            return text + ' ' + value;
        } catch (Exception e) {
            return text + ' -';
        }
    }

    @IsTest
    static void suffixes() {
        List<String> out = new List<String>();
        for (String text : new List<String>{
            '001x000xxx35tPNAAA', '001x000xxx35tPNAAY', '001x000xxx35tpnAAY', '001x000xxx35tPNAAI', '001x000xxx35tPNAAQ',
            '001x000xxx35tpnAAA', '001x000xxx35tPNBAA', '001x000xxx35tPNIAA', '001x000xxx35tPNAAB', '0014H00002abcDEQAY',
            '0014h00002abcdeQAY', '0014H00002ABCDEQAY', '0014H00002abcDEAAA', '001AbC000000000AAA', '001000000000001BAA',
            '001000000000001QAA', '001000000000001A0A', '001000000000001555', '001000000000001AA6', '001000000000001aaa' }) {
            out.add(shown(text));
        }
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest
    static void sets() {
        List<String> out = new List<String>();
        out.add('empty ' + new Set<Integer>().hashCode());
        out.add('three ' + new Set<Integer>{ 10, 20, 30 }.hashCode());
        out.add('strings ' + new Set<String>{ 'a', 'b' }.hashCode());
        out.add('map ' + new Map<String, Long>().hashCode() + ' ' + new Map<String, Long>{ 'a' => 1L }.hashCode() + ' ' + new Map<Integer, Integer>{ 1 => 2, 3 => 4 }.hashCode());
        System.assertEquals('', String.join(out, '\n'));
    }
}
