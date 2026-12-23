class Counter {
    protected Integer count = 0;
    protected void bump() {
        count++;
    }
}
class DoubleCounter extends Counter {
    public Integer twice() {
        bump();
        bump();
        return count;
    }
}
System.debug(new DoubleCounter().twice());
