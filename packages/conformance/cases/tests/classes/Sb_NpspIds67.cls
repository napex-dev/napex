// The same as Sb_NpspIds53 at API 67.
public class Sb_NpspIds67 {
    public static String observe() {
        List<String> out = new List<String>();
        for (String s : new List<String>{ '00000000000000A001', '00000000000000AAAQ', '00000000000000Aaaq', '001000000000001aaa', '001000000000001', 'not an id' }) {
            try { Id a = s; out.add('assign ' + s + ' ' + a); } catch (Exception e) { out.add('assign ' + s + ' ' + e.getTypeName()); }
            try { out.add('valueOf ' + s + ' ' + Id.valueOf(s)); } catch (Exception e) { out.add('valueOf ' + s + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        try {
            Account acc = (Account) JSON.deserialize('{"Id":"00000000000000A001"}', Account.class);
            String text = acc.Id;
            Map<Id, String> m = new Map<Id, String>{ acc.Id => 'found' };
            out.add('map ' + m.get(Id.valueOf(text)) + ' ' + (Id.valueOf(text) == acc.Id) + ' ' + Id.valueOf(text));
        } catch (Exception e) { out.add('map ' + e.getTypeName() + ' ' + e.getMessage()); }
        return String.join(out, '|');
    }
}
