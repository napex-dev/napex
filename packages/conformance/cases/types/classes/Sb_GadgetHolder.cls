public class Sb_GadgetHolder {
    public class Sb_Gadget {}
    public class Sb_GadgetException extends Exception {}
    public interface Sb_Outline {}
    public class Dot implements Sb_Outline {}
    public String take(Sb_Gadget g) {
        return 'the inner one';
    }
    public void fail() {
        throw new Sb_GadgetException('inner');
    }
}
