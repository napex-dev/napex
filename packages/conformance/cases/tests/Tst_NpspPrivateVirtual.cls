// A private virtual method of a class of API 53 and a method of its signature in a subclass elsewhere, written without override: which one the base class's own call runs.
@IsTest
private class Tst_NpspPrivateVirtual {
    class Sub extends Sb_NpspVirt53 {
        private String who() { return 'sub'; }
    }

    @IsTest static void call() { System.assert(false, 'R: ' + new Sub().call()); }
}
