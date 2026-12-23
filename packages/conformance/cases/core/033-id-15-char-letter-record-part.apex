List<String> out = new List<String>();
for (String raw : new List<String>{ '001x000xxx35tPN', '0124H000000Qkzl', '001000000000001', '001AbCdEfGhIjKl', '001zzzzzzzzzzzz', '0014H00002abcDE', '001x000xxx35tPNAAA', '001x000xxx35tP' }) {
    try {
        Id v = raw;
        out.add(raw + ' -> ' + v + ' type ' + v.getSObjectType());
    } catch (Exception e) {
        out.add(raw + ' ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
try {
    Contact c = new Contact(LastName = 'x');
    c.put('AccountId', '001x000xxx35tPN');
    out.add('put ' + c.AccountId);
} catch (Exception e) {
    out.add('put ' + e.getTypeName() + ' ' + e.getMessage());
}
out.add('valueOf ' + Id.valueOf('001x000xxx35tPN'));
out.add('instanceof Id ' + (((Object) '001x000xxx35tPN') instanceof Id));
for (String s : out) System.debug(s);
