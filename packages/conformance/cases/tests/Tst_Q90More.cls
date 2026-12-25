@IsTest
private class Tst_Q90More {
    static void show(List<String> out) {
        System.assertEquals('', String.join(out, '\n'));
    }

    static String mark(String text) {
        try {
            Id value = Id.valueOf(text);
            return value == null ? '?' : '+';
        } catch (Exception e) {
            return '-';
        }
    }

    @IsTest
    static void idPrefixes() {
        String chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
        List<String> out = new List<String>();
        String first = 'first ';
        String second = 'second ';
        String third = 'third ';
        for (Integer i = 0; i < chars.length(); i++) {
            String c = chars.substring(i, i + 1);
            first += c + mark(c + '01000000000001') + ' ';
            second += c + mark('0' + c + '1000000000001') + ' ';
            third += c + mark('00' + c + '000000000001') + ' ';
        }
        out.add(first);
        out.add(second);
        out.add(third);
        out.add('custom ' + mark('a00000000000001') + mark('a0X000000000001') + mark('a99000000000001') + mark('aZZ000000000001') + mark('azz000000000001') + mark('m00000000000001') + mark('e00000000000001') + mark('z00000000000001') + mark('A00000000000001') + mark('Z00000000000001') + mark('ZZZ000000000001') + mark('Zzz000000000001') + mark('zZZ000000000001') + mark('zzz000000000000'));
        out.add('prefixes ' + mark('000000000000001') + mark('100000000000001') + mark('500000000000001') + mark('800000000000001') + mark('00D000000000001') + mark('00Q000000000001') + mark('701000000000001') + mark('ka0000000000001') + mark('abc000000000001') + mark('aaa000000000001') + mark('bbb000000000001') + mark('xyz000000000001') + mark('999000000000001') + mark('099000000000001'));
        out.add('tails ' + mark('001zz0000000001') + mark('001000zzzzzzzzz') + mark('001ZZZZZZZZZZZZ') + mark('001zzzzzzzzzzzz') + mark('001aaaaaaaaaaaa') + mark('001000000000000') + mark('001999999999999') + mark('001AAAAAAAAAAAA'));
        String base = 'abcdefghijklmno';
        out.add('fixed ' + mark('001defghijklmno') + mark('abc000ghijklmno') + mark('abcde0ghijklmno') + mark('abcdef000000001') + mark('001000ghijklmno') + mark('001de0000000001') + mark('abc000000000001') + mark(base.toUpperCase()) + mark('001defghijklmnO'));
        show(out);
    }

    static String mac(String name) {
        try {
            return EncodingUtil.convertToHex(Crypto.generateMac(name, Blob.valueOf('data'), Blob.valueOf('key'))).left(16);
        } catch (Exception e) {
            return '-';
        }
    }

    @IsTest
    static void macNames() {
        List<String> out = new List<String>();
        for (String name : new List<String>{ 'hmac-sha1', 'hmac-sha256', 'Hmac-SHA256', 'HMAC-SHA256', 'hmac-SHA256', 'hmac-sha-256', 'hmac-sha512', 'hmac-sha384', 'hmac-sha224', 'hmac-md5', 'hmac-SHA1', 'hmacsha-256', 'hmac-sha3-256', 'hmacsha1', 'hmacsha512', 'hmacsha384', 'hmacmd5', 'HmacSHA3-224', 'HmacSHA3-512', 'hmacsha3_256', 'hmac_sha256', 'hmac-sha_256', ' HmacSHA256' }) {
            out.add(name + ' ' + mac(name));
        }
        show(out);
    }

    static String verified(String name) {
        try {
            return String.valueOf(Crypto.verifyHMac(name, Blob.valueOf('data'), Blob.valueOf('key'), Crypto.generateMac('hmacSHA256', Blob.valueOf('data'), Blob.valueOf('key'))));
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }

    @IsTest
    static void leadEmail() {
        Lead l = new Lead(LastName = 'Caps', Company = 'Caps', Email = 'MiXed.Lead@Example.COM');
        insert l;
        Case c = new Case(SuppliedEmail = 'MiXed.Case@Example.COM');
        insert c;
        Account a = new Account(Name = 'Caps');
        insert a;
        Contact k = new Contact(LastName = 'Caps', AccountId = a.Id, Email = '  Padded.Mail@Example.COM  ');
        insert k;
        List<String> out = new List<String>();
        out.add('lead ' + [SELECT Email FROM Lead WHERE Id = :l.Id].Email);
        out.add('case ' + [SELECT SuppliedEmail, ContactEmail FROM Case WHERE Id = :c.Id].SuppliedEmail);
        out.add('contact [' + [SELECT Email FROM Contact WHERE Id = :k.Id].Email + ']');
        out.add('group ' + [SELECT Email e FROM Lead WHERE Id = :l.Id GROUP BY Email][0].get('e'));
        show(out);
    }

    @IsTest
    static void ownDomains() {
        List<String> out = new List<String>();
        for (String host : new List<String>{ DomainCreator.getOrgMyDomainHostname(), DomainCreator.getLightningHostname(), DomainCreator.getVisualforceHostname('abc') }) {
            try {
                System.Domain d = DomainParser.parse(host);
                out.add(d.getDomainType() + ' ' + d.getMyDomainName() + ' ' + d.getSandboxName());
            } catch (Exception e) {
                out.add(e.getTypeName() + ': ' + e.getMessage());
            }
        }
        out.add('vf upper ' + DomainCreator.getVisualforceHostname('MyPkg'));
        show(out);
    }
}
