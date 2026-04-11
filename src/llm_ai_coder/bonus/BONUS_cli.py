"""Command‑line interface helpers (bonus features)."""

import click

@click.group()
def cli():
    pass

@cli.command()
def hello():
    print("Hello from bonus CLI")

if __name__ == "__main__":
    cli()
