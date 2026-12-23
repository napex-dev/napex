class Money {
    Integer cents;
    Money(Integer cents) {
        this.cents = cents;
    }
    public override String toString() {
        return 'Money(' + cents + ')';
    }
}
Money m = new Money(250);
System.debug(m);
System.debug('total: ' + m);
System.debug(String.valueOf(m));
