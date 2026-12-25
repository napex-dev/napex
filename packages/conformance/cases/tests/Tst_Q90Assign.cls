@IsTest
private class Tst_Q90Assign {
    @IsTest
    static void assigned() {
        List<String> out = new List<String>();
        for (String text : new List<String>{
            '001000000000001AAB', '001000000000001aaa', '001000000000001A0A', '001000000000001555', '001000000000001___', '001x000xxx35tpnAAY',
            '001x000xxx35tPNBAA', 'Z01000000000001', 'ABC1D2000000001', '000000000000000', '000000000000001', '001999999999999', '001zz0000000001',
            '0010100z0000000', '001010z00000000', '001000000000001', '00100000000000_', '00100000000000', 'zzz000000000001', 'a0X000000000001AAA' }) {
            try {
                Id value = text;
                out.add(text + ' ' + value);
            } catch (Exception e) {
                out.add(text + ' -');
            }
        }
        System.assertEquals('', String.join(out, '\n'));
    }
}
