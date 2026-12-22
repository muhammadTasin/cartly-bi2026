import pytest

from engine import synth, train


@pytest.fixture(scope="session")
def orders():
    return synth.make_orders()


@pytest.fixture(scope="session")
def scores(orders):
    return train.fit(orders)
