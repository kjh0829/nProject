"""Set-in sleeve geometry and matching print coordinates for the fixed wardrobe camera."""
from math import atan2, cos, pi, sin

import numpy as np

# Pixel centre, half-width, slope and camera-space depth of each upper arm.
HEMS = {-1: (264, 344, 22, .36, -21.40), 1: (399, 331, 21, -.29, -21.95)}
FRONT_DROP = 4.2


def sleeve_cap(side):
    """Set the sleeve into the shoulder, from under the yoke to the upper arm."""
    return [(side*x,depth,z,width,thickness) for x,depth,z,width,thickness in (
        (.270,.024,4.268,.097,.147), (.376,.024,4.224,.136,.171),
        (.465,.025,4.182,.146,.182), (.538,.026,4.139,.154,.180),
        (.588,.030,4.081,.159,.171), (.637,.036,4.010,.157,.161))]


def seat_short_sleeve(sleeve, scene):
    """Fit a shallow elliptical hem around the upper arm in the posed camera."""
    # Camera centre and half-width of each hem, its slope and the depth of
    # the matching bare upper arm. Front fabric turns down over the skin.
    from mathutils import Vector
    x, y, radius, slope, depth = HEMS[sleeve["studio_side"]]
    camera = scene.camera
    unit = camera.data.ortho_scale / 1060
    matrix = camera.matrix_world.inverted() @ sleeve.matrix_world
    inverse = matrix.inverted()
    count = sleeve["hem_segments"]
    vertices = sleeve.data.vertices
    rim = [matrix @ vertex.co for vertex in vertices[-count:]]
    centre = sum(rim, Vector()) / count
    angles = [2*pi*i/count for i in range(count)]
    # Use the projected ring's own winding on each side of the body.
    phase = atan2(sum((p.x-centre.x)*sin(a) for p,a in zip(rim,angles)),
                  sum((p.x-centre.x)*cos(a) for p,a in zip(rim,angles)))
    facing = sum((p.z-centre.z)*sin(a-phase) for p,a in zip(rim,angles))
    for i, angle in enumerate(angles):
        across = radius*cos(angle-phase)
        front = sin(angle-phase) * (1 if facing > 0 else -1)
        target = Vector(((x+across-340)*unit, (530-y-slope*across-FRONT_DROP*front)*unit,
                         depth+.148*front))
        offset = target-rim[i]
        for row, weight in enumerate((1.,.97,.87,.36,.07)):
            v = vertices[len(vertices)-(row+1)*count+i]
            v.co = inverse @ (matrix @ v.co + weight*offset)


def fit_sleeve_print(X,Y,u,v):
    # Register the front lip in the original open sleeve to the hem on
    # the worn model. The painted lining lies on the other side of this
    # curve and must not become a brown stripe on the outside of the arm.
    x, y, radius, slope, _ = HEMS[-1]
    along = np.clip((X-x)/radius,-1,1)
    rim = y + slope*(X-x) + FRONT_DROP*np.sqrt(1-along**2)
    across = np.clip(X+.28*np.minimum(0,Y-rim),x-radius,x+radius)
    source_x = 231+(across-(x-radius))*46/(2*radius)
    lip = np.interp(source_x,[231,237,245,252,260,268,274,277],
                    [310,310,311.2,313.5,316.8,321,325,327])
    inside_sleeve = np.clip((x+radius+1+.34*(y-Y)-X)/3,0,1)
    band = np.clip((Y-rim+33)/29,0,1)*inside_sleeve
    band *= (Y<y+21)
    band = band*band*(3-2*band)
    return u*(1-band)+source_x*band, v*(1-band)+(lip-1.3+np.minimum(0,Y-rim))*band
