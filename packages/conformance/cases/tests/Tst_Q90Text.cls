@IsTest
private class Tst_Q90Text {
    static void show(List<String> out) {
        System.assertEquals('', String.join(out, '\n'));
    }

    static String idOf(String text) {
        try {
            Id value = Id.valueOf(text);
            return 'ok ' + value;
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }

    @IsTest
    static void idPositions() {
        String base = '001000000000001';
        List<String> out = new List<String>();
        List<String> marks = new List<String>{ 'a', 'Z', '9', '_', '-' };
        for (Integer i = 0; i < 15; i++) {
            String line = 'at ' + i + ' ';
            for (String mark : marks) {
                String text = base.substring(0, i) + mark + base.substring(i + 1);
                line += mark + (idOf(text).startsWith('ok') ? '+' : '-') + ' ';
            }
            out.add(line);
        }
        for (String text : new List<String>{ 'zzz000000000001', '000000000000000', 'abcdefghijklmno', 'abcde0ghijklmno', 'ABC1D2000000001', '001000000000001AAA', '001000000000001AAB', '001000000000001aaa', '00100000000000', '0010000000000011', '00100000000000111' }) {
            out.add(text + ' ' + idOf(text));
        }
        show(out);
    }

    @IsTest
    static void valueOfObject() {
        Date d = Date.newInstance(2024, 3, 5);
        Datetime dt = Datetime.newInstanceGmt(2024, 3, 5, 14, 7, 9);
        Object od = d;
        Object odt = dt;
        Time t = Time.newInstance(14, 7, 9, 5);
        Object ot = t;
        Object dec = 1.50;
        Object dbl = 1.5d;
        Object lng = 5L;
        Object blb = Blob.valueOf('ab');
        List<String> out = new List<String>();
        out.add('date ' + String.valueOf(d));
        out.add('date object ' + String.valueOf(od));
        out.add('date concat ' + od);
        out.add('datetime ' + String.valueOf(dt));
        out.add('datetime object ' + String.valueOf(odt));
        out.add('datetime concat ' + odt);
        out.add('datetime typed concat ' + dt);
        out.add('time object ' + String.valueOf(ot));
        out.add('decimal object ' + String.valueOf(dec));
        out.add('double object ' + String.valueOf(dbl));
        out.add('long object ' + String.valueOf(lng));
        out.add('blob object ' + String.valueOf(blb));
        out.add('list ' + String.valueOf(new List<Object>{ od, odt }));
        out.add('valueOfGmt ' + String.valueOfGmt(dt));
        show(out);
    }

    static String found(String regex, String input) {
        try {
            Matcher m = Pattern.compile(regex).matcher(input);
            List<String> hits = new List<String>();
            while (m.find()) {
                hits.add('[' + m.group() + ']');
            }
            return String.join(hits, '') + ' matches=' + Pattern.matches(regex, input) + ' replaced=' + input.replaceAll(regex, '#') + ' first=' + input.replaceFirst(regex, '#') + ' split=' + String.join(input.split(regex), ',');
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }

    @IsTest
    static void backreferences() {
        List<String> out = new List<String>();
        out.add('grouped ' + found('(a)\\1', 'aaa'));
        out.add('empty capture ' + found('(a*)b\\1', 'b'));
        out.add('forward ' + found('\\1(a)', 'a aa'));
        out.add('no such group ' + found('(a)|b\\2', 'b'));
        show(out);
    }

    static String mac(String name) {
        try {
            return EncodingUtil.convertToHex(Crypto.generateMac(name, Blob.valueOf('data'), Blob.valueOf('key'))).left(16);
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }

    @IsTest
    static void macNames() {
        List<String> out = new List<String>();
        for (String name : new List<String>{ 'HmacSHA256', 'hmacsha256', 'HMACSHA256', 'HmacSHA-256', 'hmac-sha256', 'HmacSHA-1', 'HmacSHA-512', 'HmacSHA-384', 'HmacMD-5', 'HmacSHA224', 'HmacSHA-224', 'HmacSHA3-256', 'HmacSHA_256', 'SHA256' }) {
            out.add(name + ' ' + mac(name));
        }
        show(out);
    }

    static String stamp(String text) {
        try {
            return 'local ' + Datetime.valueOf(text).formatGmt('yyyy-MM-dd HH:mm:ss.SSS') + ' gmt ' + Datetime.valueOfGmt(text).formatGmt('yyyy-MM-dd HH:mm:ss.SSS');
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }

    @IsTest
    static void datetimeTails() {
        List<String> out = new List<String>();
        for (String text : new List<String>{ '2024-01-02 03:04:05', '2024-01-02 03:04:056', '2024-01-02 03:04:0567', '2024-01-02 03:04:05.5', '2024-01-02 03:04:05abc', '2024-01-02 03:04:05 6', '2024-01-02 03:04:05Z', '2024-01-02 03:004:05', '2024-01-02 003:04:05', '2024-01-002 03:04:05', '2024-01-02 03:04:5' }) {
            out.add(text + ' => ' + stamp(text));
        }
        show(out);
    }

    @IsTest
    static void negativeParts() {
        List<String> out = new List<String>();
        out.add('month -1 ' + Date.newInstance(2024, -1, 5));
        out.add('month 0 ' + Date.newInstance(2024, 0, 5));
        out.add('day -3 ' + Date.newInstance(2024, 3, -3));
        out.add('day 0 ' + Date.newInstance(2024, 3, 0));
        out.add('both ' + Date.newInstance(2024, -13, -40));
        out.add('hour -1 ' + Datetime.newInstanceGmt(2024, 3, 5, -1, 0, 0).formatGmt('yyyy-MM-dd HH:mm:ss'));
        out.add('minute -5 ' + Datetime.newInstanceGmt(2024, 3, 5, 0, -5, 0).formatGmt('yyyy-MM-dd HH:mm:ss'));
        out.add('second -5 ' + Datetime.newInstanceGmt(2024, 3, 5, 0, 0, -5).formatGmt('yyyy-MM-dd HH:mm:ss'));
        out.add('gmt month -1 ' + Datetime.newInstanceGmt(2024, -1, -1).formatGmt('yyyy-MM-dd HH:mm:ss'));
        out.add('local day -1 ' + Datetime.newInstance(2024, 3, -1).format('yyyy-MM-dd HH:mm:ss'));
        out.add('local hour -1 ' + Datetime.newInstance(2024, 3, 5, -1, 0, 0).format('yyyy-MM-dd HH:mm:ss'));
        out.add('time -1 ' + Time.newInstance(-1, -1, -1, -1));
        show(out);
    }

    @IsTest
    static void collectionHashes() {
        List<String> out = new List<String>();
        out.add('integer ' + new List<Integer>{ 1, -1 }.hashCode());
        out.add('long ' + new List<Long>{ 1L }.hashCode() + ' ' + new List<Long>{ -1L }.hashCode() + ' ' + new List<Long>{ 4294967296L }.hashCode() + ' ' + new List<Long>{ 123456789012345L }.hashCode());
        out.add('boolean ' + new List<Boolean>{ true }.hashCode() + ' ' + new List<Boolean>{ false }.hashCode());
        out.add('double ' + new List<Double>{ 0.0 }.hashCode() + ' ' + new List<Double>{ 1.5 }.hashCode() + ' ' + new List<Double>{ -2.0 }.hashCode() + ' ' + new List<Double>{ 100.0 }.hashCode() + ' ' + new List<Double>{ 0.1 }.hashCode() + ' ' + new List<Double>{ 10000000000.0 }.hashCode());
        out.add('decimal ' + new List<Decimal>{ 0 }.hashCode() + ' ' + new List<Decimal>{ 1.5 }.hashCode() + ' ' + new List<Decimal>{ 1.50 }.hashCode() + ' ' + new List<Decimal>{ 100 }.hashCode() + ' ' + new List<Decimal>{ Decimal.valueOf('100').stripTrailingZeros() }.hashCode() + ' ' + new List<Decimal>{ -1 }.hashCode() + ' ' + new List<Decimal>{ 0.1 }.hashCode() + ' ' + new List<Decimal>{ 123456789012345678.90 }.hashCode() + ' ' + new List<Decimal>{ -12345.678 }.hashCode());
        out.add('string ' + new List<String>{ 'abc' }.hashCode() + ' ' + new List<String>{ '' }.hashCode());
        out.add('null ' + new List<Object>{ null }.hashCode() + ' empty ' + new List<Object>().hashCode());
        out.add('date ' + new List<Date>{ Date.newInstance(2024, 3, 5) }.hashCode() + ' ' + new List<Date>{ Date.newInstance(1960, 1, 1) }.hashCode());
        out.add('datetime ' + new List<Datetime>{ Datetime.newInstanceGmt(2024, 3, 5, 14, 7, 9) }.hashCode() + ' ' + new List<Datetime>{ Datetime.newInstanceGmt(1960, 1, 1, 1, 1, 1) }.hashCode());
        out.add('time ' + new List<Time>{ Time.newInstance(14, 7, 9, 5) }.hashCode());
        out.add('id ' + new List<Id>{ '001000000000001' }.hashCode());
        out.add('blob ' + new List<Blob>{ Blob.valueOf('ab') }.hashCode());
        out.add('set ' + new Set<Long>{ 1L, 2L }.hashCode() + ' ' + new Set<Decimal>{ 1.5 }.hashCode());
        out.add('nested ' + new List<List<Long>>{ new List<Long>{ 1L } }.hashCode());
        show(out);
    }

    @IsTest
    static void referenceHashes() {
        RestRequest a = new RestRequest();
        RestRequest b = new RestRequest();
        RestResponse c = new RestResponse();
        List<String> out = new List<String>();
        out.add('stable ' + (a.hashCode() == a.hashCode()) + ' ' + (c.hashCode() == c.hashCode()));
        out.add('distinct ' + (a.hashCode() != b.hashCode()));
        out.add('equals ' + (a == b) + ' ' + a.equals(b) + ' ' + a.equals(a));
        a.requestURI = '/x';
        Integer before = a.hashCode();
        a.requestURI = '/y';
        out.add('after change ' + (before == a.hashCode()));
        out.add('set ' + new Set<RestRequest>{ a, b, a }.size());
        show(out);
    }

    class ByLog implements Comparator<Integer> {
        List<String> calls = new List<String>();

        public Integer compare(Integer a, Integer b) {
            calls.add(a + ':' + b);
            return a - b;
        }
    }

    @IsTest
    static void compareOrder() {
        List<String> out = new List<String>();
        for (Integer size : new List<Integer>{ 2, 8, 31, 32, 33, 40, 70 }) {
            List<Integer> values = new List<Integer>();
            for (Integer i = 0; i < size; i++) {
                values.add(Math.mod(i * 37 + 11, 101));
            }
            ByLog order = new ByLog();
            values.sort(order);
            String calls = String.join(order.calls, ' ');
            out.add(size + ' calls ' + order.calls.size() + ' md5 ' + EncodingUtil.convertToHex(Crypto.generateDigest('MD5', Blob.valueOf(calls))) + ' head ' + calls.left(120));
        }
        show(out);
    }

    @IsTest
    static void hostnames() {
        List<String> out = new List<String>();
        out.add('org ' + DomainCreator.getOrgMyDomainHostname());
        out.add('lightning ' + DomainCreator.getLightningHostname());
        out.add('vf ' + DomainCreator.getVisualforceHostname('abc'));
        out.add('vf c ' + DomainCreator.getVisualforceHostname('c'));
        show(out);
    }
}
