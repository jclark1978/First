import pygame

GRAVITY = 500


class Ball:
    """A simple physics ball."""

    def __init__(self, pos, radius=15):
        self.pos = pygame.Vector2(pos)
        self.vel = pygame.Vector2(0, 0)
        self.radius = radius

    def update(self, dt):
        self.vel.y += GRAVITY * dt
        self.pos += self.vel * dt

    def draw(self, surface):
        pygame.draw.circle(surface, (200, 30, 30), self.pos, self.radius)

    def collide_platform(self, platform):
        rect = pygame.Rect(platform.pos, platform.size)
        if rect.collidepoint(self.pos.x, self.pos.y + self.radius):
            self.pos.y = rect.top - self.radius
            if self.vel.y > 0:
                self.vel.y *= -0.6

    def collide_bounds(self, width, height):
        if self.pos.x < self.radius:
            self.pos.x = self.radius
            self.vel.x *= -0.6
        if self.pos.x > width - self.radius:
            self.pos.x = width - self.radius
            self.vel.x *= -0.6
        if self.pos.y < self.radius:
            self.pos.y = self.radius
            self.vel.y *= -0.6
        if self.pos.y > height - self.radius:
            self.pos.y = height - self.radius
            self.vel.y *= -0.6


class Platform:
    """Axis aligned platform."""

    def __init__(self, pos, size=(100, 20)):
        self.pos = pos
        self.size = size

    def draw(self, surface):
        pygame.draw.rect(surface, (120, 120, 120), pygame.Rect(self.pos, self.size))


class Fan:
    """Zone that pushes the ball upward when inside."""

    def __init__(self, pos, size=(60, 20), force=400):
        self.pos = pos
        self.size = size
        self.force = force

    def draw(self, surface):
        pygame.draw.rect(surface, (150, 150, 255), pygame.Rect(self.pos, self.size))

    def affect(self, ball):
        rect = pygame.Rect(self.pos, self.size)
        if rect.collidepoint(ball.pos):
            ball.vel.y -= self.force


class Goal:
    def __init__(self, pos, radius=25):
        self.pos = pygame.Vector2(pos)
        self.radius = radius

    def draw(self, surface):
        pygame.draw.circle(surface, (30, 200, 30), self.pos, self.radius, 3)

    def reached(self, ball):
        return self.pos.distance_to(ball.pos) < self.radius
