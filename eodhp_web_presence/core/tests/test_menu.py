import re

from django.contrib.auth.models import AnonymousUser, User
from django.template.loader import render_to_string
from django.test import SimpleTestCase, override_settings


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class TestMenuTemplate(SimpleTestCase):
    def render_menu(self, user=None, is_hub_admin=False) -> str:
        return render_to_string(
            "menu.html",
            {
                "user": user or AnonymousUser(),
                "is_hub_admin": is_hub_admin,
                "notebooks_url": "/notebooks",
                "workspaces_ui_url": "/workspaces",
                "userdocs_url": "https://docs.example.com",
                "sg_rc_ui_url": "/static-apps/sg-rc-ui/prod/index.html",
            },
        )

    def test_dropdown_parent_destinations_match_nav_labels_and_are_distinctive(self):
        html = self.render_menu()

        assert '<div class="menu top" id="mainMenu">' in html
        assert '<span class="dropdown__label">About</span>' in html
        assert '<a class="dropdown__parent-link" href="/about/">About</a>' in html
        assert '<span class="dropdown__label">Data</span>' in html
        assert '<a class="dropdown__parent-link" href="/data/">Data</a>' in html
        assert '<span class="dropdown__label">Getting Started</span>' in html
        assert '<a class="dropdown__parent-link" href="/docs/">Getting Started</a>' in html

    def test_dropdown_parents_render_as_accessible_buttons(self):
        html = self.render_menu()

        expected_menu_ids = {
            "about-menu",
            "data-menu",
            "getting-started-menu",
            "catalogue-menu-mobile",
            "catalogue-menu-desktop",
        }

        controlled_menu_ids = set(re.findall(r'aria-controls="([^"]+)"', html))
        rendered_menu_ids = set(re.findall(r'id="([^"]+-menu(?:-[^"]+)?)"', html))

        assert expected_menu_ids <= controlled_menu_ids
        assert expected_menu_ids <= rendered_menu_ids

        for menu_id in expected_menu_ids:
            assert (
                f'<button type="button" class="dropdown__toggle" aria-expanded="false" aria-controls="{menu_id}"'
            ) in html

    def test_catalogue_dropdown_contains_browse_parent_link(self):
        html = self.render_menu()

        assert '<span class="dropdown__label">Catalogue</span>' in html
        assert (
            html.count('<a class="dropdown__parent-link" href="/static-apps/sg-rc-ui/prod/index.html#/">Browse</a>')
            == 2
        )

    def test_authenticated_account_menus_are_accessible_buttons(self):
        html = self.render_menu(User(username="test-user"))

        # One account menu serves both layouts so it stays in the header bar on phones.
        assert html.count('aria-controls="account-menu"') == 1
        assert (
            '<button type="button" class="dropdown__toggle" aria-expanded="false" '
            'aria-controls="account-menu" aria-label="Account menu">'
        ) in html
        assert (
            '<button type="button" class="dropdown__sub-toggle" aria-expanded="false" aria-haspopup="true">'
        ) in html
        assert "<strong>test-user</strong>" in html

    def test_sign_in_renders_once_outside_the_collapsible_nav(self):
        html = self.render_menu()

        assert html.count(">Sign in</a>") == 1
        nav = html[html.index('<nav class="menu__nav"') : html.index("</nav>")]
        assert "Sign in" not in nav
        assert 'aria-controls="menuNav"' in html

    def test_account_menu_links_accounting_pages_in_rc_ui(self):
        html = self.render_menu(User(username="test-user"))

        assert "<span>Accounting / Billing</span>" in html
        assert '<a href="/static-apps/sg-rc-ui/prod/index.html#/accounting/credits">Credits</a>' in html
        assert '<a href="/static-apps/sg-rc-ui/prod/index.html#/accounting/usage">Usage</a>' in html

    def test_account_menu_links_hub_usage_for_hub_admins_only(self):
        hub_link = '<a href="/static-apps/sg-rc-ui/prod/index.html#/accounting/hub">All workspaces</a>'

        assert hub_link not in self.render_menu(User(username="test-user"))
        assert self.render_menu(User(username="test-user"), is_hub_admin=True).count(hub_link) == 1

    def test_account_menu_links_saved_sets(self):
        html = self.render_menu(User(username="test-user"))

        assert '<a href="/static-apps/sg-rc-ui/prod/index.html#/my-data/saved-sets">Saved sets</a>' in html

    def test_account_menu_has_no_publishing_placeholder(self):
        html = self.render_menu(User(username="test-user"))

        assert "Publishing" not in html

    def test_account_menu_links_s3_credentials(self):
        html = self.render_menu(User(username="test-user"))

        assert '<a href="/static-apps/sg-rc-ui/prod/index.html#/settings/s3-credentials">S3 credentials</a>' in html
