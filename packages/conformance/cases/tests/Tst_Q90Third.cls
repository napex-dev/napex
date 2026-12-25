@IsTest
private class Tst_Q90Third {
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
    static void idNumberBounds() {
        List<String> out = new List<String>();
        for (String server : new List<String>{ '00', '01', '10', 'zz' }) {
            for (String digit : new List<String>{ '1', '9', 'A', 'a', 'z' }) {
                String line = server + ' ' + digit + ' ';
                for (Integer at = 5; at < 15; at++) {
                    String tail = '0000000000';
                    Integer i = at - 5;
                    line += mark('001' + server + tail.substring(0, i) + digit + tail.substring(i + 1));
                }
                out.add(line);
            }
        }
        out.add('real ' + mark('0013t00002AbcdE') + mark('001HF000006Z2LF') + mark('0059O00001Fv6HN') + mark('00NHF000004XLI3') + mark('001zzzzz0000001') + mark('001000000000000') + mark('001000000000001') + mark('000000000000001') + mark('001000000000000AAA'));
        show(out);
    }

    @IsTest
    static void customEmail() {
        Sb_Nest__c n = new Sb_Nest__c(Mail__c = '  MiXed.Nest@Example.COM  ', Note__c = '  MiXed  ');
        insert as system n;
        Sb_Nest__c read = [SELECT Mail__c, Note__c FROM Sb_Nest__c WHERE Id = :n.Id WITH SYSTEM_MODE];
        show(new List<String>{ 'memory [' + n.Mail__c + ']', 'soql [' + read.Mail__c + ']', 'text [' + read.Note__c + ']' });
    }
}
