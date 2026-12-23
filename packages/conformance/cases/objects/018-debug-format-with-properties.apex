class Mixed {
    Integer a = 1;
    public String name { get; set; }
    public Integer computed {
        get { return 5; }
    }
    Integer b = 2;
}
Mixed m = new Mixed();
m.name = 'n';
System.debug(m);
