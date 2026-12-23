class Account2 {
    public String name { get; set; }
    public Integer balance { get; private set; }
    public Integer doubled {
        get { return balance * 2; }
    }
    private Integer raw;
    public Integer clamped {
        get { return raw; }
        set { raw = value > 100 ? 100 : value; }
    }
    Account2() {
        balance = 21;
    }
}
Account2 a = new Account2();
a.name = 'Acme';
System.debug(a.name);
System.debug(a.doubled);
a.clamped = 500;
System.debug(a.clamped);
a.clamped = 7;
System.debug(a.clamped);
