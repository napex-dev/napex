class Money {
    public Integer cents;
    public Money(Integer cents) {
        this.cents = cents;
    }
    public override String toString() {
        return cents + 'c';
    }
    public Boolean equals(Object o) {
        return true;
    }
    public Integer hashCode() {
        return cents;
    }
}
class Coin extends Money {
    public Coin(Integer c) {
        super(c);
    }
}
Coin c = new Coin(5);
System.debug(c);
System.debug('value: ' + c);
System.debug(c == new Money(6));
