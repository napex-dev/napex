class Order {
    Integer zeta = 1;
    public Integer yProp { get; set; }
    Integer alpha = 2;
    public Integer bProp { get; set; }
    Integer mid = 3;
    public Integer mProp { get; set; }
}
Order o = new Order();
o.yProp = 10;
o.bProp = 20;
o.mProp = 30;
System.debug(o);
