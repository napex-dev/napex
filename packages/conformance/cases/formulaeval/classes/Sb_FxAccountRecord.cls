global class Sb_FxAccountRecord extends Sb_FxBase {
    global Account record {
        get {
            return (Account) this.newSobject;
        }
    }
    global String label = 'plain';
    global Integer count = 3;
}
