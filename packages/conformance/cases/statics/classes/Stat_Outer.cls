public class Stat_Outer {
    public static Integer made = 0;

    public class Item {
        public Integer v;
        public Item(Integer v) {
            this.v = v;
            made++;
        }
    }

    public static Item make(Integer v) {
        return new Item(v);
    }
}
